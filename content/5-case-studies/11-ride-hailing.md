# Design a ride-hailing app

**Difficulty:** hard. **The hard part:** searching constantly moving locations, and never assigning one driver twice.

## Requirements

**Functional**

- A rider can see drivers nearby, ask for a ride, and follow it.
- A driver gets one offer at a time, and can accept or refuse it.

**Non-functional**

- A rider gets a driver within 10 seconds at p95, if one is free nearby.
- **A driver is never given to two riders.**
- A driver's position on the map may be 5 seconds old. An accepted trip is never lost.
- 99.95%, and a problem in one city does not reach the others.
- Assumed: 1 million active drivers, each sending a position every 4 seconds, and 20 million rides a day.

**Out of scope:** prices, payment, and planning a ride for tomorrow.

## Estimates

1 million ÷ 4 = 250,000 location updates/s. Ride requests: perhaps 20 million a day, about 230/s. **Therefore:** the newest locations belong in memory, not in a database. Trips fit in a relational database.

## API and data

```text
WebSocket (driver)  position { lat, lng, at }      offer { ride_id, pickup } -> accept or refuse
POST /v1/rides      { pickup, destination }        + Idempotency-Key  -> 201 { ride_id }
GET  /v1/rides/{id}                                (live updates come over a WebSocket)
```

`drivers(id, status, ride_id, offer_expires)` and `rides(id, rider_id, driver_id, status, requested_at)`

`cell -> drivers` in memory only

**The query that matters:** which free drivers are near this point? An ordinary index cannot answer that well, which is why the map is cut into cells.

## Design

```text
Driver app --WebSocket--> Location service --> In-memory geo index (by city)
                                 +--> Kafka --> history, analytics
Rider app --> Trip service --> Matching service --> geo index
                   |                  +--> reserve in Trips DB, then offer (through the Location service)
                   +--> Trips DB (source of truth)
```

## Deep dives

**Geo index.** Divide the map into cells ([H3](https://h3geo.org/) or geohash). Keep `cell -> drivers`. To search, take the rider's cell and its neighbours, and widen until there are enough. Only the newest position matters, and losing the index is fine: it refills within seconds. Expire drivers who stop reporting.

**Distance is not time.** A driver 300 m away across a river may be 15 minutes off. Shortlist by distance, then rank by estimated travel time.

**No double assignment.** Reserve the driver with an atomic change:

```sql
UPDATE drivers SET status = 'offered', ride_id = :ride, offer_expires = now() + interval '15 seconds'
WHERE id = :driver
  AND (status = 'available' OR (status = 'offered' AND offer_expires < now()));
```

One row changed means you have the driver. Zero means someone else was first, so try the next. An expired offer counts as available in the query itself, so a crash never leaves a driver stuck.

**Accepting** is conditional too: it works only if the driver is still `offered` for **this** ride and the offer has not expired. Update the driver and the trip in one transaction. So a late "yes" cannot give one ride two drivers.

**Batch matching.** Giving each rider the nearest driver at once is not best overall. Collecting requests for a couple of seconds and solving them together lowers the total wait.

**Trip states.** `REQUESTED → OFFERED → ACCEPTED → ARRIVED → STARTED → COMPLETED`, plus cancellation, and `OFFERED → REQUESTED` when a driver refuses or does not answer. Allow only valid transitions, and record each as an event.

**Surge pricing.** Compare demand and supply per cell in a stream. Lock the quoted price for the rider.

**One system per city.** Cities are independent, so run them separately. One failing city does not affect the others.

## Failure

The driver goes through a tunnel: the app stores points and sends them later. The trip continues, as its state is on the server.

## Push further

How do you calculate the fare fairly when GPS data has gaps?

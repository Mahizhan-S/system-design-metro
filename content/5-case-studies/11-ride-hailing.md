# Design a ride-hailing app

**Difficulty:** hard. **The hard part:** searching constantly moving locations, and never assigning one driver twice.

## Requirements

- See nearby drivers, request a ride, be matched in seconds, follow the trip.
- One driver has at most one ride offer at a time.
- 1 million active drivers, each sending its location every 4 seconds.

## Estimates

1 million ÷ 4 = 250,000 location updates/s. Ride requests: perhaps 20 million a day, about 230/s. **Therefore:** locations need memory, not disk. Trips fit in a relational database.

## Design

```text
Driver app --WebSocket--> Location service --> In-memory geo index (by city)
                                 +--> Kafka --> history, analytics
Rider app --> Trip service --> Matching service --> geo index
                   |                  +--> offer to driver
                   +--> Trips DB (source of truth)
```

## Deep dives

**Geo index.** Divide the map into cells ([H3](https://h3geo.org/) or geohash). Keep `cell -> drivers`. To search, take the rider's cell and its neighbours, and widen until there are enough. Only the newest position matters, and losing the index is fine: it refills within seconds. Expire drivers who stop reporting.

**Distance is not time.** A driver 300 m away across a river may be 15 minutes off. Shortlist by distance, then rank by estimated travel time.

**No double assignment.** Reserve the driver with an atomic change:

```sql
UPDATE drivers SET status = 'offered', ride_id = :ride, offer_expires = now() + interval '15 seconds'
WHERE id = :driver AND status = 'available';
```

One row changed means you have the driver. Zero means someone else was first, so try the next. Expired offers release the driver.

**Batch matching.** Giving each rider the nearest driver at once is not best overall. Collecting requests for a couple of seconds and solving them together lowers the total wait.

**Trip states.** `REQUESTED → OFFERED → ACCEPTED → ARRIVED → STARTED → COMPLETED`, plus cancellation. Allow only valid transitions, and record each as an event.

**Surge pricing.** Compare demand and supply per cell in a stream. Lock the quoted price for the rider.

**Cells by city.** Cities are independent, so run them separately. One failing city does not affect the others.

## Failure

The driver goes through a tunnel: the app stores points and sends them later. The trip continues, as its state is on the server.

## Push further

How do you calculate the fare fairly when GPS data has gaps?

# Design a maps and navigation app

**Difficulty:** hard. **The hard part:** the road network of a planet does not fit in one search.

## Requirements

**Functional**

- A user can find an address, and see a map.
- A user can get a good route with an arrival time.
- A driver is guided on the way, with live traffic.

**Non-functional**

- A route appears within 2 seconds at p95. Map pictures appear within 200 ms.
- Guidance goes on without a connection, because missing a turn is worse than waiting.
- 99.95%. Traffic may be a minute or two old.
- Assumed: 1 billion daily users, one route each, and 50 million people navigating at the busiest time.

**Out of scope:** making the map itself. Roads and addresses are supplied.

## Estimates

Assume 1 billion daily users and 1 route each: about 11,600 routes/s. Assume 50 million people navigating at the busiest time, each sending a batch of positions every 15 seconds: about 3.3 million writes/s. **Therefore:** positions are a stream to summarise, not rows to keep and query. Map pictures are static, so a CDN should serve nearly all of them.

## Design

```text
Phone --> CDN --> Object storage                  map tiles
  |
  +--> Route service --> Road graph (in memory, by region)
  |                          ^
  |                          +-- current speed per road --+
  |                                                       |
  +--> Location service --> Event log --> Stream job -----+--> history
```

Two halves that barely touch: **showing** the map and **finding** the way.

## Deep dives

**Geocoding** turns "10 Main Street" into latitude and longitude. It is a search problem: spelling mistakes, abbreviations, and three Main Streets. Use a search index and prefer nearby results.

**Tiles.** Cut the world into squares. At zoom 0, one tile shows everything, and each further level splits every tile into four, so level *z* has 4^z tiles. A screen needs only a few. The phone works out the names from its position, such as `/v12/14/8508/5393`, so no server has to be asked which ones to fetch. The version in the path lets a CDN cache each tile for a very long time.

Modern apps send **vector tiles**: shapes rather than pictures. They are smaller, turn smoothly, and the phone draws them in any style.

**Roads are a graph.** Junctions are nodes and roads are edges. An edge's weight is **time**, not distance, which is why 15 km by motorway can beat 10 km through the centre.

**Finding the route.** Dijkstra's algorithm spreads out evenly in all directions. A* does the same, but leans towards the destination. Both are fine for a city. Across a continent they would visit tens of millions of junctions, so:

1. Split the graph into tiles and load only those needed.
2. Work out shortcuts beforehand. Long trips use small roads only near the two ends, so the middle can run on a much smaller network of main roads. **Contraction hierarchies** are the well-known method.

**Traffic.** Match each position to a road, as GPS can be several metres off. Calculate the average speed per road for each minute in a stream, and mix it with what is usual for that hour. Update edge weights, not routes. Precomputed shortcuts must be cheap to refresh when weights change, so this is a real design constraint.

**Arrival time.** Add up the predicted time of each road *at the moment you will reach it*. For a road you reach in an hour, the traffic in an hour matters, not the traffic now.

**On the road.** The phone keeps the route and nearby tiles, and follows GPS by itself. So directions carry on without a mobile signal. In a tunnel GPS is lost too, so the phone estimates its position from the last speed and its motion sensors. Ask the server again only when the driver leaves the route, or when a much better one appears.

**Everyone takes the shortcut.** If all drivers are sent down the same quiet street, it is no longer quiet. Spread them over routes that are nearly as good.

**Privacy.** Someone's journeys reveal their home, work and doctor. Traffic needs speeds, not names. Remove identities early, cut off the start and end of trips, and keep raw traces briefly.

## Failure

With no live traffic, use historical speeds. With no route service, a phone with a downloaded region can still find a way.

## Push further

A bridge closes. How quickly do all routes avoid it, and what must be recalculated?

> Topic and outline inspired by NeetCode's "Design Google Maps" lesson. The design and wording here are my own.

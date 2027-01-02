# Design a video platform

**Difficulty:** medium to hard. **The hard part:** processing uploads, and the cost of delivery.

## Requirements

**Functional**

- A creator can upload a video.
- A viewer can watch it on any device, on good and bad connections.

**Non-functional**

- Playing starts within 2 seconds at p95, and rarely stops.
- 99.95% of plays start. An uploaded original is never lost.
- A new video may take some minutes to be ready.
- Assumed: 1 million uploads a day, 100 million viewers a day for 30 minutes each.

**Out of scope:** live video, recommendations, comments and ads.

## Estimates

1 million × 500 MB = 500 TB of originals a day. 100 million viewers × 30 minutes at 3 Mbps: each uses about 675 MB, so 67 PB a day, or about 6 Tbps on average. **Therefore:** delivery dominates cost, and a CDN is the heart of the design.

## Design

```text
Upload:  Client -> signed URL -> Object storage -> event -> Queue
                                                              |
           split -> [transcode pieces in parallel] -> package -> Object storage
                                                              |
Watch:   Player -> API (details, signed URLs)                 |
         Player <---------------- CDN <-----------------------+
```

## Deep dives

**Adaptive bitrate.** Encode each video at several qualities and cut it into pieces of 2 to 6 seconds. A **manifest** lists them (HLS or DASH). The player measures its speed and picks the quality of each next piece. No special server is needed: it is ordinary files over HTTP.

**Transcoding.** Split the video into pieces and process them in parallel, so an hour-long film takes minutes. Each step is a repeatable job with saved progress, run by a workflow engine. Use cheap interruptible machines. Publish low quality first so the video is available sooner.

**How many workers?** Use [Little's law](../1-foundations/03-numbers-and-estimation.md). 1 million uploads a day is about 12 a second. If each needs 10 minutes of one worker's time, then 12 × 600 = about 7,000 workers are busy at any moment, and more at peak. With only 700 workers, a tenth of that, the queue would grow all day and never recover.

**Codecs.** AV1 and HEVC save bandwidth over H.264 and take more computing to encode. Use them for videos many people watch, where the saving repays the effort.

**CDN.** A few videos get most views. Send popular ones to edges in advance. Serve rare ones from a regional cache. At the largest scale, companies put their own caches inside internet providers.

**View counts.** Send events to a stream, remove bots and duplicates, and aggregate. Approximate now, exact later.

**Protection.** Signed URLs for private videos, and DRM for licensed films. Compare fingerprints at upload to find copyrighted material.

## Failure

If a transcoding step fails, retry that piece only. If one CDN has trouble, the player switches to another.

## Push further

What changes for live streaming with a delay under 5 seconds?

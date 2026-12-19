// Replicate change signals only. Each browser must fetch its own authorized view.
export function createLiveFeed() {
  const connections = new Map();
  function write(response, text) {
    if (response.destroyed || response.writableEnded) {
      connections.delete(response);
      return;
    }
    // A stalled client should reconnect and resync instead of buffering indefinitely.
    if (!response.write(text)) {
      connections.delete(response);
      response.destroy();
    }
  }
  const timer = setInterval(() => {
    for (const response of connections.keys())
      write(response, "data: ping\n\n");
  }, 15000);
  timer.unref();
  return {
    open(response, staff) {
      if (connections.size >= 500) {
        response.writeHead(503, { "Retry-After": "5" });
        response.end();
        return;
      }
      response.writeHead(200, {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-store, no-transform",
        "X-Accel-Buffering": "no",
      });
      connections.set(response, staff);
      response.once("close", () => connections.delete(response));
      write(response, "retry: 2000\ndata: sync\n\n");
    },
    publish(topic) {
      const restricted = topic === "report" || topic === "drills";
      for (const [response, staff] of connections) {
        if (!restricted || staff) write(response, "data: " + topic + "\n\n");
      }
    },
    close() {
      clearInterval(timer);
      for (const response of connections.keys()) response.end();
      connections.clear();
    },
  };
}

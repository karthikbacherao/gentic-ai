export function createStream(fetchApiResults) {
  return new ReadableStream({
    async start(controller) {
      try {
        for await (const chunk of fetchApiResults()) {
          controller.enqueue(encodeChunk(chunk));
        }
        controller.close();
      } catch (error) {
				console.error('an error occured while processing the stream', error);
        controller.error("An error occurred while processing the stream.");
      }
    },
  });
}

export function encodeChunk(chunk) {
  return new TextEncoder().encode(`${chunk}\n`);
}

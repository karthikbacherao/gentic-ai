import { useLoggly } from '@repo/lib/loggly/provider';

/*
 * Initial implementation of fetch streams
 * Add object streaming support and data chunks next
 */
export async function useStream(url, options = {}, onChunk) {

	if (!window.ReadableStream) {
  	console.error("ReadableStream is NOT supported!");
		return "ReadableStreams are not supported in your browser";
	}

	try { 

		console.info('streaming from - ', url);
  	const response = await fetch(url, options);
  	if (!response.body || response.body.getReader === undefined) {
  		console.error("ReadableStream is NOT supported!");
  	  throw new Error("ReadableStream not supported in this browser.");
  	}

  	const reader = response.body.getReader();
  	const decoder = new TextDecoder();
  	let done = false;

  	while (!done) {
  	  const { value, done: isDone } = await reader.read();
  	  done = isDone;
  	  if (value) {
  	    const chunk = decoder.decode(value);
  	    if (onChunk) {
  	      onChunk(chunk); // Pass the chunk to the provided callback
  	    }
  	  }
  	}

  	return "Stream complete";
	} catch (err) {
  	console.error(err, "ReadableStream error");
		throw err;
	}
}

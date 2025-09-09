import { useEffect, useState } from "react"
import axios from "axios";
import { useLoggly } from '@repo/lib/loggly/tracker';

export default function useFetchPoll(url, options, pollInterval=1000, 
	condition, timeout=20000) {

	const [data, setData] = useState(null);
	const [error, setError] = useState(null);
	const [isLoading, setIsLoading] = useState(false);
	const logger = useLoggly();

	/**
	 * use a callback to fetch data on a polling interval
	 *
	 * Poll an endpoint at a specified interval until a given condition is met.
	 * @param {string} url - The URL to poll.
	 * @param {number} pollInterval - The interval (in milliseconds) between each poll.
	 * @param {Function} condition - A callback function to evaluate the condition. Should return true to stop polling.
	 * @param {number} timeout - The maximum time (in milliseconds) to keep polling before timing out.
	 * @returns {Promise} - Resolves when the condition is met or rejects if the timeout is reached.
	 */
	async function pollEndpoint(url, options, pollInterval, condition, timeout = 60000) {
	  const startTime = Date.now();
	
	  return new Promise((resolve, reject) => {
	    const poll = async () => {
	      try {
	        // Fetch data from the endpoint
	        const response = await axios.get(url, options);
	        const data = response.data;
	
	        // Check if the condition is satisfied
	        if (condition(data)) {
	          console.log(`Condition met. Stopping polling.`);
	          return resolve(data);
	        }
	
	        // Check for timeout
	        if (Date.now() - startTime >= timeout) {
	          console.error(`Polling timed out after ${timeout}ms.`);
	          return reject(new Error('Polling timed out'));
	        }
	
	        // Poll again after the specified interval
	        console.log(`Condition not met. Polling again in ${pollInterval}ms...`);
	        setTimeout(poll, pollInterval);
	      } catch (error) {
	        console.error(`Error while polling: ${error.message}`);
	        reject(error);
	      }
	    };
	
	    // Start polling
	    poll();
	  });
	}

	const fetchData = async () => {

  	// const condition = (data) => data.completed === true;
		// pollInterval = 5000
		try {
			setIsLoading(true);
			logger.info('polling - ', url);
			const response = await pollEndpoint(url, options, pollInterval,
				condition, timeout);
			logger.info('data recvd - ', response.data);
			setData(response.data);
		} catch(err){
			setError(err);
		}

		setIsLoading(false);
	}

	useEffect() {
		fetchData();
	}, [url])
	
	return { data, error, isLoading };

}

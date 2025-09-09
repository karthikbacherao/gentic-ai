import { useEffect, useState } from "react"
import prisma from '@repo/database';
import { useLoggly } from '@repo/lib/loggly/provider';

export default function useDbPoll(table, action, query, pollInterval, condition, timeout) {

	const [data, setData] = useState(null);
	const [error, setError] = useState(null);
	const [isLoading, setIsLoading] = useState(false);
	const logger = useLoggly();

	/**
	 * use a callback to fetch data on a polling interval
	 *
	 * Poll an endpoint at a specified interval until a given condition is met.
	 * @param {number} pollInterval - The interval (in milliseconds) between each poll.
	 * @param {Function} condition - A callback function to evaluate the condition. Should return true to stop polling.
	 * @param {number} timeout - The maximum time (in milliseconds) to keep polling before timing out.
	 * @returns {Promise} - Resolves when the condition is met or rejects if the timeout is reached.
	 */
	async function pollDb(table, action, query, pollInterval, condition, timeout = 60000) {

	  const startTime = Date.now();
	
	  return new Promise((resolve, reject) => {
	    const poll = async () => {
	      try {
	        // Fetch data from the endpoint
					const data = await prisma[table][action](query);
	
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

	const fetchDbPoll = async () => {

		logger.info(`fetching+polling from DB: ${table}, action - ${action}, 
			${query}`);

		try {
			setIsLoading(true);
			const response = await pollDb(table, action, query, pollInterval, condition, timeout);
			logger.info('recvd pollDb resp - ', response);
			setData(response);
		} catch(err){
			console.log(err);
			logger.error(err, `error fetching from DB: ${table}, action - ${action}, 
			${query}`);
			setError(err);
		}

		setIsLoading(false);
	}

	useEffect(() => {
		fetchDbPoll();
	}, [table, action, query, pollInterval, condition, timeout])
	
	return { data, error, isLoading };
}

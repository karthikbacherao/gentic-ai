import axios from "axios";
import { useEffect, useState } from "react"
import prisma from '@repo/database';
import { useLoggly } from '@repo/lib/loggly/tracker';

export default function useFetchDb(table, action, query) {

	const [data, setData] = useState(null);
	const [error, setError] = useState(null);
	const [isLoading, setIsLoading] = useState(false);
	const logger = useLogger();

	const fetchData = async () => {

		logger.log(`fetching from DB: ${table}, action - ${action}, 
			${query}`);

		try {
			setIsLoading(true);
			const response = await prisma[table][action](query);
			setData(response.data);
		} catch(err){
			logger.error(`error fetching from DB: ${table}, action - ${action}, 
			${query}`);
			setError(err);
		}

		setIsLoading(false);
	}

	useEffect() {
		fetchData();
	}, [table, action, query])
	
	return { data, error, isLoading };
}

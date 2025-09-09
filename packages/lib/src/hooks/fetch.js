import { useEffect, useState } from "react"
import axios from "axios";

export default function useFetch(url, options) {

	const [data, setData] = useState(null);
	const [error, setError] = useState(null);
	const [isLoading, setIsLoading] = useState(false);

	/*
	 * use a callback to fetch data on a polling interval
	 */
	const onNext = useCallback(async res => {
        const data = await res.json();
        setData(data);
 	}, [setData]);

	const fetchData = async () => {

		try {
			setIsLoading(true);
			const response = await axios.get(url, options);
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

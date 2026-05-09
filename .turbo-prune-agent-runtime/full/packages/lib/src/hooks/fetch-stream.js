import React, {useCallback, useState} from 'react';
import {useStream} from 'react-fetch-streams';

export default function useFetchStream(url, options) {

    const [data, setData] = useState({});
		const [error, setError] = useState(null);
		const [isLoading, setIsLoading] = useState(false);

    const onNext = useCallback(async res => {
        const data = await res.json();
        setData(data);
    }, [setData]);

		useEffect(() => {

			try {
				/*
				 * update to set/unset loading indicator on stream 
				 * start and stop 
				 */
				setLoading(true);
    		useStream(url, { onNext });
			} catch (err) {
				setError(err);
			}

			setLoading(false);
		}, [url]);

		return { data, isLoading, error };
};

'use client';
import axios from "axios";
import { useEffect, useState } from "react"
import prisma from '@repo/database';
import { useLoggly } from '@repo/lib/loggly/provider';
import { createClient } from '@repo/lib/utils/db/client';

export default function useSubscribeDb(table, event, filter) {

	const [data, setData] = useState(null);
	const [rows, setRows] = useState([]);
	const [error, setError] = useState(null);
	const logger = useLoggly();

	async function subscribe(table, event, filter) {

		logger.info(`subscribing to DB: ${table}, action - event - ${event}, 
			filter - ${filter}`);

		try {
			const supabase = createClient();
			const ch = supabase
  		.channel('custom-all-changes')
  		.on(
  		  'postgres_changes',
  		  {
  		    schema: 'public',
  		    event,
					table,
					filter
  		  },
  		  (row) => {
					logger.info('db table subscription new event received', table, event, row.new);
					setData(row.new);
					setRows([row.new, ...rows]);
				}
  		)
  		.subscribe();

    	// Cleanup subscription on component unmount
    	return () => {
    	  supabase.removeChannel(ch);
				//channel.unsubscribe()
    	}
		} catch (err) {
			logger.error('error receiving db table subscription', err, table);
			setError(err);
		}
	}

	useEffect(() => {
		subscribe(table, event, filter);
	}, [table, event, filter])
	
	return { data, rows, error };
}

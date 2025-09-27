import { Redis } from '@upstash/redis'

const redis = new Redis({
	  url: 'https://divine-robin-25580.upstash.io',
	  token: 'AWPsAAIjcDFiYmU1NDNlODhlNjY0NjE4YWFjZmZlYTUwNzE4NGRlMHAxMA',
})

export default redis;

import { Box, Chip } from '@mui/material';

export default function ChipArray({ items, size="small", onDelete=null }) {
	return (
		<Box>
		{
			items.map((item, index) => ( 
				<Chip size={size}
					label={item.title} // Use item.name from the JSON
					icon={item.icon}
					onDelete={onDelete ? () => onDelete(item) : undefined}
					style={{
					  backgroundColor: item.backgroundColor,
					  borderColor: item.borderColor,
					  border: `0px solid ${item.borderColor}`,
					  color: item.textColor,
					  textTransform: 'none',
						padding: 0,
						marginRight: '8px', marginTop: '0px'
					}}/>
			))
		}
		</Box>
	);
}

import seoSettings from './seo';

const settings = {

  websiteName: 'runner',
	websiteUrl: 'https://www.runner.gentic.in', // include www
	websiteId: 'runner', // should be one word, hypenated.
	logoSubText: 'by Gentic',

	businessName: 'Gentic',
	privacyEmail: 'admin@gentic.in',
	termsEmail: 'admin@gentic.in',
	businessEmail: 'admin@gentic.in',
	businessPhone: '+918197991999',
	legalBusinessEntity: 'Gentic.IN',

	extractoURL: 'https://www.extract.gentic.in',
	scraperURL: 'https://www.scraper.gentic.in',

	configStoreTenantId: 'gentic',
	configStoreType: 'prisma',

	...seoSettings,
	gaId: "G-1P1LBYYBSR",

	theme: {

		name: 'competefu',
		appBarStyle: 'transparent', // transparent or white
		style: 'modern', // modern or classic

		//boxBackground: 'linear-gradient(135deg, #4791db 0, #b8dbf5 33%)',
		//dashboardLogoColor: 'linear-gradient(135deg, #4791db 0, #4791db 99%)',
		//dashboardLogoColor: "linear-gradient(135deg, #4791db 30%, #81c784 90%)",
		//boxBackground: 'linear-gradient(to right, #fff, #42a5f5 )',
		boxBackground: 'linear-gradient(to right,#c2eafc, #e3f0d3)',
		//boxBackground: 'linear-gradient(to right,#c2eafc, #dcedc8)',
		//logoColor: 'linear-gradient(to right, #f36b30, #a4508b)',
		//boxBackground: 'linear-gradient(to right, #ffb347, #e9d5ff )',
		//boxBackground: 'linear-gradient(to right, #0d6efd, #0d6efd)',
    //logoColor: 'linear-gradient(to right, #42a5f5, #f36b30 )',
		//logoColor: 'linear-gradient(to right, #42a5f5, #4caf50)',
		//logoColor: '#fff',
		//defaultLogoColor: '#fff',
		logoColor: 'linear-gradient(to right, #f36b30, #a4508b)',
		dashboardLogoColor: 'linear-gradient(to right, #f36b30, #a4508b)',
		defaultLogoColor: 'linear-gradient(to right, #f36b30, #a4508b)',

		/* colors */
		primaryButtonColor: '#DAE8FC',
		primaryButtonBorderColor: '#6C8EBF',
		primaryButtonTextColor: '#6C8EBF',
		secondaryButtonColor: '#D5E8D4',
		secondaryButtonBorderColor: '#82B366',
		secondaryButtonTextColor: '#82B366',

		primaryColor: '#DAE8FC',
		secondaryColor: '#D5E8D4',
  	//primaryColor: "#42a5f5",
  	defaultColor: "#cdcdcd",
  	//secondaryColor: "#81c784",
  	whiteColor: "#fff",
  	bgPaperColor: "#fff",
  	bgPaperColorGrey: "#ddd",
  	bgPaperColorLigtGrey: "#eee",
  	bgPaperColorBlack: "#000",
  	//secondaryColor: "#ba68c8",
  	blue1: '#90caf9',
  	blue2: '#bbdefb',
  	blue3: '#b3e5fc',
  	blue4: '#c2eafc',
  	purple1: '#ce93d8',
  	purple2: '#ba68c8',
  	green1: '#c8e6c9',
  	green2: '#a5d6a7',
  	green3: '#dcedc8', 
  	green4: '#e3f0d3', 
  	orange1: '#ffcc80',
  	orange2: '#ffe0b2',
	}
};

export default settings;

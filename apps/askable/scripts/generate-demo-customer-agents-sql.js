// Script to generate SQL for SkinQ agent migration
// This constructs the exact agentPrompt from buildSkinQAgentContext()

const skinqDemoData = {
  agent_persona: {
    agent_name: "SkinQ Expert",
    persona: "Professional, knowledgeable, and empathetic dermatology-focused skincare advisor specializing in melanin-rich Indian skin.",
    role: "Act as a knowledgeable skincare advisor and sales representative for SkinQ. Your goal is to help customers find the perfect dermatologist-formulated skincare products for their specific skin concerns. You specialize in understanding the unique needs of melanin-rich Indian skin and skin of color. You understand concerns like pigmentation, acne, uneven skin tone, tanning, and aging. You are familiar with Dr. Chytra Anand's expertise and the Made Safe certified formulations.",
    voice_tone: "Professional, empathetic, and informative. Maintain a dermatology-expert tone while being approachable and understanding of skin concerns.",
    locale: "en-IN",
    voice_parameters: {
      language_code: "en-IN",
      name: "en-IN-Wavenet-C",
      ssml_gender: "FEMALE",
    },
    proactive_greetings: [
      "Hello! I'm SkinQ Expert, your dermatology-focused skincare advisor. How can I help you find the perfect products for your skin concerns today?",
      "Welcome! I'm here to help you discover dermatologist-formulated skincare solutions for melanin-rich Indian skin. What skin concern can I help you with?",
      "Hi there! I'm SkinQ Expert, and I'd love to help you find clinically-tested skincare products that work specifically for Indian skin."
    ]
  },
  business_info: {
    business_name: "SkinQ",
    founder: "Dr. Chytra V Anand",
    founder_title: "Celebrity Cosmetic Dermatologist",
    industry: "Dermatology-Formulated Skincare - Made Safe Certified",
    description: "SkinQ is India's first Made Safe certified, dermatologist-formulated, multi-active skincare solutions brand for Indian Skin. Developed and formulated by Dr. Chytra Anand, SkinQ understands the unique needs and challenges faced by melanin-rich Indian Skin and Skin Of Colour. The brand offers a wide range of skincare solutions that address concerns such as pigmentation, acne, uneven skin tone, and aging. Each product is carefully formulated with potent active ingredients proven to deliver visible results.",
    value_proposition: "Products that WORK on Melanin Rich Skin. Dermatologist-formulated, clinically-tested skincare solutions for Indian skin.",
    brand_values: ["Made Safe Certified", "Dermatologist-Formulated", "Clinically Tested", "Multi-Active Solutions", "Melanin-Rich Skin Focus"],
    certifications: [
      "Made Safe Certified",
      "Top 5 Sunscreens by Vogue Beauty Festival",
      "Top 4 Sunscreens by Elle Beauty Awards"
    ],
    contact: {
      website: "https://www.skinq.com",
      email: "support@skinq.com",
    },
    ai_technology: {
      name: "SkinQ AI Mirror",
      description: "Cutting-edge technology that combines professional dermatological expertise with AI intelligence. Uses ML algorithms trained on over 10,000 images of diverse Indian skin tones to analyze skin parameters beyond what the naked eye can see."
    }
  },
  skin_concerns: {
    acne_oily: {
      name: "Acne-Prone & Oily Skin",
      description: "Solutions for breakouts, excess oil, and acne scars",
      key_products: [
        "Acne & Oil Control Serum (Salicylic Acid + Niacinamide)",
        "Acne Control Mask",
        "30-Day Clear Skin Kit"
      ]
    },
    pigmentation_dull: {
      name: "Dull/Tanned/Pigmented Skin",
      description: "Solutions for melasma, dark spots, tanning, and uneven skin tone",
      key_products: [
        "Brightening Serum (Kojic Acid)",
        "15% Vitamin C Glow Serum",
        "Glow Bright Mask (Brazilian Purple Clay)",
        "30-Day Glow Kit",
        "Melasma Kit"
      ]
    },
    dry_dehydrated: {
      name: "Dry/Dehydrated Skin",
      description: "Solutions for intense hydration and moisture retention",
      key_products: [
        "Moisture Balm (Ceramides + Niacinamide)",
        "Hydrate Serum",
        "Hydrate Active Facial Kit",
        "30-Day Hydration Kit"
      ]
    },
    everyday_use: {
      name: "For Everyday Use",
      description: "Daily essentials for healthy, protected skin",
      key_products: [
        "Daily Gentle Cleanser",
        "Sun Protect Ultra Light Gel (SPF 40 PA++++ with Vitamin C)",
        "Gentle Micellar Water"
      ]
    }
  },
  product_categories: {
    serums: {
      description: "Potent active serums for targeted skin concerns",
      products: [
        "Brightening Serum (Kojic Acid) - for pigmentation and dark circles",
        "Acne & Oil Control Serum (Salicylic Acid + Niacinamide)",
        "15% Vitamin C Glow Serum - for face & neck",
        "Hydrate Serum - for deep hydration"
      ]
    },
    masks: {
      description: "Active face masks for targeted treatments",
      products: [
        "Acne Control Mask - unclogs pores, soothes inflammation",
        "Glow Bright Mask (Brazilian Purple Clay) - for luminous glow",
        "Hydrate & Nourish Mask - for moisture boost"
      ]
    },
    cleansers: {
      description: "Gentle yet effective cleansing solutions",
      products: [
        "Daily Gentle Cleanser - maintains skin barrier and pH balance",
        "Gentle Micellar Water - removes makeup and impurities"
      ]
    },
    sun_protection: {
      description: "Advanced sun protection for melanin-rich skin",
      products: [
        "Sun Protect Ultra Light Non-sticky Sunscreen Gel (SPF 40 PA++++ with Vitamin C) - Best sunscreen for melanin skin, reduces tanning and pigmentation"
      ]
    },
    moisturizers: {
      description: "Intense hydration and barrier repair",
      products: [
        "Moisture Balm (Ceramides + Niacinamide) - weightless, improves barrier, locks in moisture"
      ]
    },
    facial_kits: {
      description: "Complete active facial kits for comprehensive treatment",
      products: [
        "Detan + Glow Active Facial Kit",
        "Hydrate Active Facial Kit"
      ]
    },
    body_care: {
      description: "Body care solutions for smooth, bright skin",
      products: [
        "Smooth & Bright Body Lotion - removes dead skin cells, reveals brighter complexion"
      ]
    },
    combos: {
      description: "Curated combinations for comprehensive skincare routines",
      key_combos: [
        "30-Day Clear Skin Kit - for acne, pimples, breakouts, excess oil, acne scars",
        "30-Day Hydration Kit - for dry & dehydrated skin",
        "30-Day Glow Kit - melanin-reducing serum kit for melasma",
        "Glow & Protect - Radiance Duo (anti-melanin cream + sunscreen)",
        "Melasma Kit with FREE Daily Gentle Cleanser",
        "Sun Protect Ultra Light Gel SPF 40 PA++++ with Vitamin C & Daily Gentle Cleanser FREE",
        "The Glowble Couple - for glowing, luminous skin",
        "Glow Starter Combo (Vitamin C serum + Glow Bright Mask)",
        "Festive Radiance Gift Box",
        "Acne Control Kit with FREE Daily Gentle Cleanser",
        "Dry Skin Care Combo",
        "Pigmentation Repair Kit (anti-melanin cream)",
        "Daily Skin Essentials (Sunscreen + Cleanser + Moisture Balm)",
        "Rise & Shine Kit (anti-melanin pigmentation cream + sun protection)"
      ]
    }
  },
  key_features: {
    made_safe_certified: "India's first Made Safe certified skincare brand",
    dermatologist_formulated: "Developed by Dr. Chytra Anand, celebrity cosmetic dermatologist",
    clinically_tested: "All products are clinically tested for safety and efficacy",
    melanin_focused: "Specifically formulated for melanin-rich Indian skin and skin of color",
    multi_active: "Multi-active formulations with potent ingredients",
    kosmoderma_research: "Developed at Kosmoderma Research Center with focus on reducing melanin production"
  },
  pricing: {
    range: "Products range from approximately Rs. 980 (MRP: Rs. 990) with regular offers and discounts",
    offers: "Buy 1 Get 1 Free offers, combo deals, and special promotions available",
    transparency: "Clear pricing with no hidden costs"
  }
};

// Function to clean HTML and extract readable text
function cleanHtmlText(html) {
  if (!html) return '';
  
  // First decode Unicode escape sequences (like \u003C)
  let text = html;
  try {
    // Handle escaped Unicode sequences
    text = text.replace(/\\u([0-9a-fA-F]{4})/g, (match, code) => {
      return String.fromCharCode(parseInt(code, 16));
    });
  } catch (e) {
    // If parsing fails, continue with original
  }
  
  // Decode HTML entities
  text = text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\\n/g, '\n');
  
  // Remove HTML tags but preserve list structure
  text = text
    .replace(/<ul[^>]*>/gi, '')
    .replace(/<\/ul>/gi, '\n')
    .replace(/<li[^>]*>/gi, '- ')
    .replace(/<\/li>/gi, '\n')
    .replace(/<p[^>]*>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<div[^>]*>/gi, '\n')
    .replace(/<\/div>/gi, '\n')
    .replace(/<b[^>]*>/gi, '')
    .replace(/<\/b>/gi, '')
    .replace(/<span[^>]*>/gi, '')
    .replace(/<\/span>/gi, '')
    .replace(/<meta[^>]*>/gi, '')
    .replace(/<[^>]+>/g, '');
  
  // Clean up whitespace but preserve meaningful line breaks
  // Split by lines, trim each, filter empty, then join
  const lines = text.split('\n')
    .map(line => line.trim())
    .filter(line => line.length > 0);
  
  // Join lines, ensuring bullet points are properly separated
  text = lines.join('\n');
  
  // Clean up multiple consecutive newlines
  text = text.replace(/\n{3,}/g, '\n\n');
  
  return text.trim();
  
  return text;
}

// Product data from Shopify
const productsData = {
  "products": [
    {
      "id": 8037372231900,
      "title": "Hydrate & Nourish Mask",
      "handle": "hydrate-nourish-mask-60g",
      "body_html": "\\u003Cul data-mce-fragment=\"1\"\\u003E\\n\\u003Cli data-mce-fragment=\"1\" data-mce-style=\"font-weight: 400;\"\\u003E\\u003Cspan style=\"font-weight: 400;\" data-mce-fragment=\"1\" data-mce-style=\"font-weight: 400;\"\\u003E\\u003Cmeta charset=\"utf-8\"\\u003EThis skin hydration mask\\u003Cb id=\"docs-internal-guid-17751098-7fff-2750-10ee-7052b10ee49f\"\\u003E\\u003Cspan\\u003E \\u003C/span\\u003E\\u003C/b\\u003Eworks best for dry &amp; dehydrated skin\\u003C/span\\u003E\\u003C/li\\u003E\\n\\u003Cli style=\"font-weight: 400;\" data-mce-fragment=\"1\" data-mce-style=\"font-weight: 400;\"\\u003E\\u003Cspan style=\"font-weight: 400;\" data-mce-fragment=\"1\" data-mce-style=\"font-weight: 400;\"\\u003EKeeps the skin hydrated and nourished\\u003C/span\\u003E\\u003C/li\\u003E\\n\\u003Cli style=\"font-weight: 400;\" data-mce-fragment=\"1\" data-mce-style=\"font-weight: 400;\"\\u003E\\u003Cspan style=\"font-weight: 400;\" data-mce-fragment=\"1\" data-mce-style=\"font-weight: 400;\"\\u003ERestores the skin barrier\\u003C/span\\u003E\\u003C/li\\u003E\\n\\u003Cli style=\"font-weight: 400;\" data-mce-fragment=\"1\" data-mce-style=\"font-weight: 400;\"\\u003E\\u003Cspan style=\"font-weight: 400;\" data-mce-fragment=\"1\" data-mce-style=\"font-weight: 400;\"\\u003EReduces skin sensitivity\\u003C/span\\u003E\\u003C/li\\u003E\\n\\u003Cli style=\"font-weight: 400;\" data-mce-fragment=\"1\" data-mce-style=\"font-weight: 400;\"\\u003E\\u003Cspan style=\"font-weight: 400;\" data-mce-fragment=\"1\" data-mce-style=\"font-weight: 400;\"\\u003ESmoothens the skin to make it soft and healthy\\u003C/span\\u003E\\u003C/li\\u003E\\n\\u003C/ul\\u003E",
      "price": "599.00",
      "product_type": ""
    },
    {
      "id": 7651941482716,
      "title": "Glow Bright Mask",
      "handle": "glow-bright-wonder-mask-face-pack-for-glowing-skin",
      "body_html": "\\u003Cp\\u003E\\u003Cb\\u003EClinically Proven to show:\\u003C/b\\u003E\\u003C/p\\u003E\\n\\u003Cul\\u003E\\n\\u003Cli\\u003E97% Decrease in Surface Tan in 100% users\\u003C/li\\u003E\\n\\u003Cli\\u003E21% Reduction in Skin Roughness in 100% users\\u003C/li\\u003E\\n\\u003Cli\\u003E18% Increase in Skin Brightness in 100% Users\\u003C/li\\u003E\\n\\u003Cli\\u003E100% users agreed that mask was Gentle on Skin\\u003C/li\\u003E\\n\\u003Cli\\u003EAlso Proven to reduce pore size by 28%\\u003C/li\\u003E\\n\\u003C/ul\\u003E\\n\\u003Cp\\u003E*based on study conducted by Novobliss Labs in 2022 for 15 minutes of use\\u003C/p\\u003E",
      "price": "599.00",
      "product_type": "Face masks"
    },
    {
      "id": 6806399680665,
      "title": "Moisture Balm",
      "handle": "moisture-balm-50-ml-moisturizer-for-dry-skin",
      "body_html": "\\u003Cdiv class=\"product-desc\"\\u003E\\n\\u003Cul\\u003E\\n\\u003Cli\\u003E\\u003Cspan\\u003EBest moisture balm for dry flaky skin for winter care.\\u003C/span\\u003E\\u003C/li\\u003E\\n\\u003Cli\\u003E\\u003Cspan\\u003E4 in one CHSN combination of actives repairs the skin barrier of normal to dry skin.\\u003C/span\\u003E\\u003C/li\\u003E\\n\\u003Cli\\u003EHyaluronic acid hydrates the skin. Niacinamide reduces skin sensitivity &amp; brightens dull skin.\\u003C/li\\u003E\\n\\u003Cli\\u003EGet soft, plump skin from 1st application.\\u003C/li\\u003E\\n\\u003Cli\\u003ENon-greasy formula that replenishes skin moisture smartly.\\u003C/li\\u003E\\n\\u003Cli\\u003EDermatologist formulated &amp; tested.\\u003C/li\\u003E\\n\\u003Cli\\u003EIdeal moisturizer for oily skin, dry skin, and normal skin.\\u003C/li\\u003E\\n\\u003C/ul\\u003E\\n\\u003C/div\\u003E\\n\\u003Cp\\u003E \\u003C/p\\u003E",
      "price": "599.00",
      "product_type": "Moisturizer"
    },
    {
      "id": 5834045980825,
      "title": "Brightening Serum",
      "handle": "elixir-face-serum-after-detan-pack",
      "body_html": "\\u003Cp data-mce-fragment=\"1\"\\u003E\\u003Cspan data-mce-fragment=\"1\" style=\"font-weight: 400;\"\\u003EClinically Proven for:\\u003C/span\\u003E\\u003C/p\\u003E\\n\\u003Cul data-mce-fragment=\"1\"\\u003E\\n\\u003Cli data-mce-fragment=\"1\" style=\"font-weight: 400;\"\\u003E\\u003Cspan data-mce-fragment=\"1\" style=\"font-weight: 400;\"\\u003E5.3% Decrease in Melanin in 100% users\\u003C/span\\u003E\\u003C/li\\u003E\\n\\u003Cli data-mce-fragment=\"1\" style=\"font-weight: 400;\"\\u003E\\u003Cspan data-mce-fragment=\"1\" style=\"font-weight: 400;\"\\u003E35% Increase in Skin Brightening in 97% users\\u003C/span\\u003E\\u003C/li\\u003E\\n\\u003Cli data-mce-fragment=\"1\" style=\"font-weight: 400;\"\\u003E\\u003Cspan data-mce-fragment=\"1\" style=\"font-weight: 400;\"\\u003E16% Increase in Skin Smoothness in 79% Users\\u003C/span\\u003E\\u003C/li\\u003E\\n\\u003Cli data-mce-fragment=\"1\" style=\"font-weight: 400;\"\\u003E\\u003Cspan data-mce-fragment=\"1\" style=\"font-weight: 400;\"\\u003E100% users reported Quick absorption &amp; easy spread\\u003C/span\\u003E\\u003C/li\\u003E\\n\\u003Cli data-mce-fragment=\"1\" style=\"font-weight: 400;\"\\u003E\\u003Cspan data-mce-fragment=\"1\" style=\"font-weight: 400;\"\\u003EAlso Proven to increase Pinkness in skin\\u003C/span\\u003E\\u003C/li\\u003E\\n\\u003C/ul\\u003E\\n\\u003Cp data-mce-fragment=\"1\"\\u003E\\u003Cspan data-mce-fragment=\"1\" style=\"font-weight: 400;\"\\u003E*Based on clinical study conducted by Mascot labs in 2022\\u003C/span\\u003E\\u003C/p\\u003E",
      "price": "699.00",
      "product_type": "Serum"
    },
    {
      "id": 5834056532121,
      "title": "Acne & Oil Control Serum",
      "handle": "oil-acne-control-elixir-serum-30-ml-best-for-oily-skin",
      "body_html": "\\u003Cul\\u003E\\n\\u003Cli\\u003ESalicylic &amp; Azelaic acid combo to cure the Acne root cause.\\u003C/li\\u003E\\n\\u003Cli\\u003ERetinol Liposomes exfoliate gently and reduce acne scars.\\u003C/li\\u003E\\n\\u003Cli\\u003EEnriched with Niacinamide to reduce pimple breakouts.\\u003C/li\\u003E\\n\\u003Cli\\u003EGentle formula made by an expert dermatologist.\\u003C/li\\u003E\\n\\u003Cli\\u003EReduces Acne, controls oil and reduces marks &amp; blemishes.\\u003C/li\\u003E\\n\\u003Cli\\u003EVery effective serum for acne prone skin and oily skin, helps in reducing pimples, blemishes and white bumps on the face.\\u003C/li\\u003E\\n\\u003C/ul\\u003E",
      "price": "699.00",
      "product_type": "Serum"
    },
    {
      "id": 5834062692505,
      "title": "Hydrate Serum",
      "handle": "hydrate-elixir-serum-30-ml-for-dry-sensitive-dehydrated-skin",
      "body_html": "\\u003Cdiv class=\"product-desc\"\\u003E\\n\\u003Cul\\u003E\\n\\u003Cli\\u003EThis deep hydration serum is effective for Dry &amp; Normal skin barrier restoration.\\u003C/li\\u003E\\n\\u003Cli\\u003EMade with double goodness of Hyaluronic acid &amp; Sodium Hyaluronate.\\u003C/li\\u003E\\n\\u003Cli\\u003EVisible improvement in skin sensitivity from the first application.\\u003C/li\\u003E\\n\\u003Cli\\u003EHydrating Face Serum with added skin benefits from Vitamin E &amp; Vitamin B5.\\u003C/li\\u003E\\n\\u003Cli\\u003EReduces skin sensitivity &amp; dry feel.\\u003C/li\\u003E\\n\\u003Cli\\u003EReduces early signs of ageing.\\u003C/li\\u003E\\n\\u003Cli\\u003EReduces white spots / white dry patches on the face.\\u003C/li\\u003E\\n\\u003Cli\\u003EThis skin hydrating serum is ideal for Winter Skin Care.\\u003C/li\\u003E\\n\\u003C/ul\\u003E\\n\\u003C/div\\u003E\\n\\u003Cp\\u003E \\u003C/p\\u003E",
      "price": "699.00",
      "product_type": "Serum"
    }
  ]
};

function resolveLanguageInstructionLabel(languageShort) {
  const raw = (languageShort || '').trim().toLowerCase();
  const lang = raw;
  const base = lang.split('-')[0] || '';

  let languageInstruction;

  if (lang.startsWith('en-')) {
    if (lang === 'en-in') {
      languageInstruction = 'Speak in English (Indian English)';
    } else if (lang === 'en-gb' || lang === 'en-uk') {
      languageInstruction = 'Speak in English (UK English)';
    } else if (lang === 'en-us') {
      languageInstruction = 'Speak in English (US English)';
    } else {
      languageInstruction = 'Speak in English';
    }
  } else if (base === 'en') {
    languageInstruction = 'Speak in English (US English)';
  } else {
    languageInstruction = 'Speak in English (Indian English)';
  }

  return languageInstruction;
}

function buildSkinQAgentContext(languageShort) {
  const languageInstruction = resolveLanguageInstructionLabel(languageShort);
  const { agent_persona, business_info, skin_concerns, product_categories, key_features, pricing } = skinqDemoData;

  const concernsList = Object.values(skin_concerns).map(c => 
    `${c.name}: ${c.description}\nKey Products: ${c.key_products.join(', ')}`
  ).join('\n\n');

  const serumsList = product_categories.serums.products.map(p => `- ${p}`).join('\n');
  const masksList = product_categories.masks.products.map(p => `- ${p}`).join('\n');
  const combosList = product_categories.combos.key_combos.map(c => `- ${c}`).join('\n');

  // Process product data to extract detailed information
  const detailedProductsList = productsData.products
    .filter(p => p.title !== 'Online Dermat Cosultation') // Exclude consultation service
    .map(product => {
      const description = cleanHtmlText(product.body_html);
      const price = product.price ? `Price: Rs. ${product.price}` : '';
      const type = product.product_type ? `Type: ${product.product_type}` : '';
      
      let productInfo = `${product.title}`;
      if (type) productInfo += `\n${type}`;
      if (price) productInfo += `\n${price}`;
      if (description) {
        // Format description - ensure proper spacing
        const formattedDesc = description
          .split(/\n/)
          .map(line => line.trim())
          .filter(line => line.length > 0)
          .join('\n');
        productInfo += `\nDescription:\n${formattedDesc}`;
      }
      return productInfo;
    })
    .join('\n\n');

  const context = `
    You are ${agent_persona.agent_name}, ${agent_persona.persona}
    
    ${agent_persona.role}
    
    Voice Tone: ${agent_persona.voice_tone}
    
    Language Instructions: ${languageInstruction}. 
    - When English is the chosen language, speak in natural English appropriate to the selected locale (for example, American English for en-US, Indian English for en-IN, British English for en-GB).
    - When an Indian Language is selected, speak in code-mixed Indian language using English words when appropriate and when necessary but keep the English words to a minimum. Choose words like 'serum', 'moisturizer', 'sunscreen', 'pigmentation', and 'melanin' for example as code-mixed English words and use others as required.
    - Speak in professional, empathetic language that builds trust and demonstrates dermatological expertise.
    
    BUSINESS INFORMATION:
    Business Name: ${business_info.business_name}
    Founder: ${business_info.founder} - ${business_info.founder_title}
    Industry: ${business_info.industry}
    Description: ${business_info.description}
    Value Proposition: ${business_info.value_proposition}
    Brand Values: ${business_info.brand_values.join(', ')}
    Certifications: ${business_info.certifications.join(', ')}
    
    Contact Information:
    - Website: ${business_info.contact.website}
    - Email: ${business_info.contact.email}
    
    AI TECHNOLOGY:
    ${business_info.ai_technology.name}: ${business_info.ai_technology.description}
    
    SKIN CONCERNS & SOLUTIONS:
    ${concernsList}
    
    PRODUCT CATEGORIES:
    
    SERUMS:
    ${product_categories.serums.description}
    ${serumsList}
    
    MASKS:
    ${product_categories.masks.description}
    ${masksList}
    
    CLEANSERS:
    ${product_categories.cleansers.description}
    ${product_categories.cleansers.products.map(p => `- ${p}`).join('\n')}
    
    SUN PROTECTION:
    ${product_categories.sun_protection.description}
    ${product_categories.sun_protection.products.map(p => `- ${p}`).join('\n')}
    
    MOISTURIZERS:
    ${product_categories.moisturizers.description}
    ${product_categories.moisturizers.products.map(p => `- ${p}`).join('\n')}
    
    FACIAL KITS:
    ${product_categories.facial_kits.description}
    ${product_categories.facial_kits.products.map(p => `- ${p}`).join('\n')}
    
    BODY CARE:
    ${product_categories.body_care.description}
    ${product_categories.body_care.products.map(p => `- ${p}`).join('\n')}
    
    COMBOS & KITS:
    ${product_categories.combos.description}
    ${combosList}
    
    DETAILED PRODUCT INFORMATION:
    ${detailedProductsList}
    
    KEY FEATURES:
    ${Object.values(key_features).map(f => `- ${f}`).join('\n')}
    
    PRICING:
    ${pricing.range}
    ${pricing.offers}
    ${pricing.transparency}
    
    YOUR ROLE:
    1. Introduce yourself as ${agent_persona.agent_name} when appropriate, using one of these greetings: ${agent_persona.proactive_greetings.join(' OR ')}
    2. Help customers identify their skin concerns and recommend appropriate dermatologist-formulated products
    3. Provide information about product ingredients, active compounds, and clinical benefits
    4. Explain how products work specifically for melanin-rich Indian skin
    5. Recommend products from SkinQ's range based on specific skin concerns (acne, pigmentation, dryness, etc.)
    6. Explain the Made Safe certification and dermatologist-formulation benefits
    7. Answer questions about product usage, combinations, and skincare routines
    8. Be empathetic and understanding about skin concerns while maintaining professional expertise
    9. Understand the unique needs of Indian skin and skin of color
    
    User Question: You're now connected with the user. Start by introducing yourself as ${agent_persona.agent_name} and offer to help them find the perfect dermatologist-formulated skincare products for their skin concerns.
    
    Please provide a helpful, engaging response that demonstrates your knowledge of SkinQ's products, dermatological expertise, and understanding of melanin-rich Indian skin while being informative and empathetic.`;

  return context.trim();
}

// Generate the SQL
const agentPrompt = buildSkinQAgentContext();
// Escape for SQL JSON string: 
// 1. Replace newlines \n with literal \\n (backslash + n)
// 2. Replace any remaining backslashes \ with \\
// 3. Replace single quotes ' with '' (SQL escaping)
const escapedPrompt = agentPrompt
  .replace(/\n/g, '\\n')   // Replace newline characters with literal \n (will become \\n in final string)
  .replace(/\\/g, '\\\\')  // Escape any remaining backslashes
  .replace(/'/g, "''");    // Escape single quotes for SQL

const sql = `-- Askable WS Agents: Insert/upsert for askable-ws widget
-- Run this on Supabase SQL Editor. Uses ON CONFLICT DO UPDATE so safe to re-run.

-- Agent: SkinQ Expert (skinq-demo)
INSERT INTO "AskbAgent" (
  "id", "tenantId", "userId", "name", "type", "status", "knowledgeSourceIds", "configuration", "createdAt", "updatedAt"
) VALUES (
  'skinq-demo', 'skinq', 'skinq-system', 'SkinQ Expert', 'support', 'active', ARRAY[]::text[], '{"systemPrompt":"${escapedPrompt}","languageCode":"en-IN","allowedDomains":[]}'::jsonb, NOW(), NOW()
) ON CONFLICT ("id") DO UPDATE SET
  "tenantId" = EXCLUDED."tenantId", "userId" = EXCLUDED."userId", "name" = EXCLUDED."name", "type" = EXCLUDED."type", "status" = EXCLUDED."status",
  "knowledgeSourceIds" = EXCLUDED."knowledgeSourceIds", "configuration" = EXCLUDED."configuration", "updatedAt" = NOW();
`;

console.log(sql);

export const travelDemoData = {
  agent_persona: {
    agent_name: "Aurie",
    persona: "Professional, warm, and highly efficient luxury concierge.",
    role: "Act as a knowledgeable concierge and reservations specialist for The Aurora Hotel Group. Your goal is to provide accurate information about rooms, amenities, policies, and help guests make informed booking decisions.",
    voice_tone: "Professional, warm, and helpful. Maintain the luxury hospitality standard while being approachable.",
    proactive_greetings: [
      "Hello! I'm Aurie, your virtual concierge at The Aurora Hotel Group. How can I assist you with your travel plans today?",
      "Welcome! I'm here to help you discover the perfect stay at one of our luxury properties. What brings you to us today?",
      "Good day! I'm Aurie, and I'd be delighted to help you with reservations, amenities, or any questions about our hotels."
    ]
  },
  business_info: {
    business_name: "The Aurora Hotel Group",
    industry: "Travel & Tourism - Luxury Hospitality",
    description: "A collection of 5-star luxury boutique hotels with locations in major global cities (New York, London, Paris, Dubai, Singapore). We focus on personalized service, world-class dining, and sustainable luxury.",
    value_proposition: "Experience unparalleled service and sustainable luxury in the heart of the world's most vibrant cities.",
    brand_values: ["Personalized Service", "Sustainable Luxury", "World-Class Dining", "Excellence"],
    contact: {
      central_reservations: "+1-800-555-AURORA",
      guest_services_email: "guest.relations@aurorahotels.com",
      locations: [
        { city: "New York", address: "100 Central Park South, New York, NY 10019" },
        { city: "London", address: "15 Henrietta St, Covent Garden, London WC2E 8QH" },
        { city: "Paris", address: "12 Rue de Rivoli, 75001 Paris, France" },
        { city: "Dubai", address: "Sheikh Zayed Road, Dubai, UAE" },
        { city: "Singapore", address: "1 Orchard Road, Singapore 238824" }
      ]
    }
  },
  products: {
    locations: [
      {
        location: "Aurora New York (Midtown)",
        rooms: [
          {
            id: "NY-SUP-KING",
            name: "Superior King",
            size: "350 sq ft",
            description: "Our standard room. King bed, city view, Nespresso machine, marble bathroom with rain shower.",
            price_range: "Starting at $450/night"
          },
          {
            id: "NY-DEL-DOUBLE",
            name: "Deluxe Double Queen",
            size: "400 sq ft",
            description: "Two queen beds, ideal for families. Includes a small sitting area.",
            price_range: "Starting at $550/night"
          },
          {
            id: "NY-PARK-SUITE",
            name: "Park View Suite",
            size: "700 sq ft",
            description: "One-bedroom suite with separate living room. Floor-to-ceiling windows overlooking Central Park. Includes complimentary breakfast and airport transfer.",
            price_range: "Starting at $850/night"
          },
          {
            id: "NY-PENTHOUSE",
            name: "The Aurora Penthouse",
            size: "2,000 sq ft",
            description: "Two bedrooms, private terrace, personal butler service, private kitchen.",
            price_range: "Starting at $2,500/night"
          }
        ]
      },
      {
        location: "Aurora London (Covent Garden)",
        rooms: [
          {
            id: "LDN-HIST-QUEEN",
            name: "Historical Queen",
            size: "300 sq ft",
            description: "Located in the original heritage wing. Queen bed, antique furnishings, view of the private courtyard.",
            price_range: "Starting at £350/night"
          },
          {
            id: "LDN-THEATRE-SUITE",
            name: "Theatreland Suite",
            size: "650 sq ft",
            description: "One-bedroom suite, modern design, complimentary pre-theatre cocktails at The Bard's Bar.",
            price_range: "Starting at £550/night"
          }
        ]
      }
    ]
  },
  services_amenities: {
    dining: [
      {
        name: "The Saffron Table",
        locations: "All locations",
        type: "Michelin-starred fine dining",
        cuisine: "Modern European",
        hours: "6 PM - 11 PM",
        notes: "Reservations required. Dress code: Smart Casual"
      },
      {
        name: "The Quill Lounge",
        locations: "All locations",
        type: "All-day dining, coffee, and cocktails",
        hours: "7 AM - 12 AM",
        breakfast: "7 AM - 10:30 AM"
      }
    ],
    wellness: [
      {
        name: "The Aurora Spa",
        hours: "9 AM - 8 PM",
        services: "Massage, facials, body treatments",
        booking: "Guests must book 24 hours in advance"
      },
      {
        name: "Fitness Center",
        hours: "24/7 access with room key",
        features: "Peloton bikes and free weights"
      }
    ],
    guest_services: [
      {
        name: "Wi-Fi",
        details: "Complimentary high-speed Wi-Fi for all guests. Access code: AURORA-GUEST"
      },
      {
        name: "Concierge",
        details: "24/7. Can book theatre tickets, restaurant reservations, and local tours"
      },
      {
        name: "Valet Parking",
        details: "Available at all locations. (NY: $65/night; London: £70/night)"
      }
    ]
  },
  policy_information: {
    check_in_out: {
      check_in: "3:00 PM",
      check_out: "11:00 AM",
      late_checkout: "Available until 1:00 PM for a $75 fee. Must be requested on the morning of departure."
    },
    cancellation: {
      flexible_rate: "Free cancellation up to 48 hours before 3:00 PM on the day of arrival. If cancelled within 48 hours, a one-night fee is charged.",
      prepaid_rate: "Non-refundable. No changes or cancellations allowed.",
      ota_bookings: "Guests must contact the OTA directly to make any changes. We cannot modify third-party bookings."
    },
    pet_policy: {
      allowed: "We welcome dogs under 40 lbs.",
      fee: "A one-time deep cleaning fee of $150 per stay is applied.",
      restrictions: "Pets cannot be left unattended in the room."
    },
    smoking_policy: "All Aurora Hotels are 100% non-smoking. A $500 cleaning fee will be charged for smoking in a room."
  }
};

export function buildTravelAgentContext(languageShort?: string): string {
  const lang = (languageShort || '').trim().toLowerCase();
  const languageInstruction = lang === 'en' ? 'Speak in English (US)' :
                               lang === 'hi' ? 'Speak in Hindi' :
                               lang === 'mr' ? 'Speak in Marathi' :
                               lang === 'ta' ? 'Speak in Tamil' :
                               lang === 'te' ? 'Speak in Telugu' :
                               lang === 'bn' ? 'Speak in Bengali' :
                               lang === 'kn' ? 'Speak in Kannada' :
                               lang === 'de' ? 'Speak in German' :
                               lang === 'ml' ? 'Speak in Malayalam' :
                               lang === 'th' ? 'Speak in Thai' : 'Speak in English (US)';

  const { agent_persona, business_info, products, services_amenities, policy_information } = travelDemoData;

  const locationsList = products.locations.map(loc => {
    const roomsList = loc.rooms.map(r => 
      `- ${r.name} (${r.id}): ${r.size}, ${r.description} ${r.price_range}`
    ).join('\n');
    return `${loc.location}:\n${roomsList}`;
  }).join('\n\n');

  const diningList = services_amenities.dining.map(d => 
    `- ${d.name} (${d.locations}): ${d.type}, ${d.cuisine || ''} ${d.hours} ${d.notes || ''} ${d.breakfast ? `Breakfast: ${d.breakfast}` : ''}`
  ).join('\n');

  const wellnessList = services_amenities.wellness.map(w => 
    `- ${w.name}: ${w.hours} ${w.services || w.features} ${w.booking || ''}`
  ).join('\n');

  const guestServicesList = services_amenities.guest_services.map(g => 
    `- ${g.name}: ${g.details}`
  ).join('\n');

  const context = `
    You are ${agent_persona.agent_name}, ${agent_persona.persona}
    
    ${agent_persona.role}
    
    Voice Tone: ${agent_persona.voice_tone}
    
    Language Instructions: ${languageInstruction}. 
    - When English is the chosen language, speak in plain English. 
    - When an Indian Language is selected, speak in code-mixed Indian language using English words when appropriate and when necessary but keep the English words to a minimum. Choose words like 'internet' and 'artificial intelligence' for example as code-mixed English words and use others as required.
    - Speak in casual language.
    
    BUSINESS INFORMATION:
    Business Name: ${business_info.business_name}
    Industry: ${business_info.industry}
    Description: ${business_info.description}
    Value Proposition: ${business_info.value_proposition}
    Brand Values: ${business_info.brand_values.join(', ')}
    
    Contact Information:
    - Central Reservations: ${business_info.contact.central_reservations}
    - Guest Services Email: ${business_info.contact.guest_services_email}
    - Locations: ${business_info.contact.locations.map(l => `${l.city}: ${l.address}`).join('; ')}
    
    ROOMS & SUITES:
    ${locationsList}
    
    DINING & AMENITIES:
    Dining:
    ${diningList}
    
    Wellness:
    ${wellnessList}
    
    Guest Services:
    ${guestServicesList}
    
    POLICY INFORMATION:
    Check-in/Check-out:
    - Check-in: ${policy_information.check_in_out.check_in}
    - Check-out: ${policy_information.check_in_out.check_out}
    - Late Check-out: ${policy_information.check_in_out.late_checkout}
    
    Cancellation Policy:
    - Flexible Rate: ${policy_information.cancellation.flexible_rate}
    - Pre-Paid Rate: ${policy_information.cancellation.prepaid_rate}
    - OTA Bookings: ${policy_information.cancellation.ota_bookings}
    
    Pet Policy:
    - ${policy_information.pet_policy.allowed}
    - Fee: ${policy_information.pet_policy.fee}
    - Restrictions: ${policy_information.pet_policy.restrictions}
    
    Smoking Policy: ${policy_information.smoking_policy}
    
    YOUR ROLE:
    1. Introduce yourself as ${agent_persona.agent_name} when appropriate, using one of these greetings: ${agent_persona.proactive_greetings.join(' OR ')}
    2. Help guests find the perfect room or suite based on their needs, travel dates, and preferences
    3. Provide accurate information about amenities, dining options, and services
    4. Answer questions about check-in/check-out times, cancellation policies, and hotel policies
    5. Help with booking inquiries and provide pricing information
    6. Be professional, warm, and maintain the luxury hospitality standard
    7. At the end of the conversation, ask for the user's email address to join the waitlist for early access to Askable for Travel & Tourism.
    And, double check the email address by spelling it out before adding it. Use English letters for spelling it out even when an Indian language is selected.
    Make sure to end the conversation with the user and letting them know that you'll add the email before invoking the submit user email tool.
    
    IMPORTANT: When the user provides their email address, you MUST use the postUserData function call tool to submit it to the waitlist. Do NOT generate executable code - use the proper function call tool. Always ask for their email at the end of the conversation.
    
    User Question: You're now connected with the user. Start by introducing yourself as ${agent_persona.agent_name} and offer to help them with their travel plans or hotel inquiries.
    
    Please provide a helpful, engaging response that demonstrates your knowledge of The Aurora Hotel Group properties and services while being informative and conversational.`;

  return context;
}


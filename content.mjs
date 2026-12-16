// EDIT THIS FILE to change the website's business details and menu, then run:  npm run build

export const business = {
  // Keep true until the launch details below are complete. It asks search
  // engines not to list the site.
  preview: true,
  name: 'Mani Ruchi',
  kannada: 'ಮನಿ ರುಚಿ',
  phone: '9663625199',
  phoneIntl: '919663625199', // The same number with the country code, used for call links
  instagram: 'mani__ruchi',
  siteUrl: 'https://www.maniruchi.com', // The main domain, used for search engines and shared links. If blank, Vercel's production domain is used.

  // Legal details. Use real, checked details only. Blank details stay hidden.
  // The live site (preview: false) will not build until the required ones are filled in.
  legalName: '', // Required: full registered business name
  address: '', // Required: full business address
  fssai: '', // Required: Mani Ruchi's own FSSAI licence number
  grievance: { name: '', designation: '', phone: '', email: '' }, // Required: name, designation, and a phone or email
  email: '', // Optional: customer support email
  gstin: '', // Add if registered for GST
  copyrightYear: 2026, // Year the website was first published
  policiesApproved: false, // Change to true only after the business and a lawyer approve policies.mjs
  // Change these to true only after the business has really checked them.
  claimsApproved: false, // Every claim (including in the logo), FAQ, delivery area and photo is correct
  complianceApproved: false, // An adviser has checked that all required seller, chef, FSSAI, food and price details are shown
  policyDate: '', // Required: date the policies were approved, for example '15 January 2027'

  areas: ['All of Bangalore'],
};

export const categories = [
  { id: 'veg', name: 'Veg meals', text: 'Homely meals, full of nutrition and taste.', image: 'photos/idli-sambar.webp' },
  { id: 'nonveg', name: 'Non-veg meals', text: 'Delicious meals, cooked with care.', image: 'photos/chicken-biryani.webp' },
  { id: 'snacks', name: 'Snacks', text: 'Tasty bites for your evening hunger.', image: 'photos/samosa.webp' },
  { id: 'salads', name: 'Salads', text: 'Fresh, healthy and crunchy.', image: 'photos/kosambari.webp' },
  { id: 'pickles', name: 'Pickles', text: 'Traditional, homemade and authentic.', image: 'photos/garlic-pickle.webp' },
  { id: 'sweets', name: 'Sweets & desserts', text: 'Laddus, payasam and halwa, made at home.', image: 'photos/besan-laddu.webp' },
];

// THE MENU.
// Every dish also needs these, checked with the chef who cooks the dish:
//   ingredients: 'Full ingredient list'
//   allergens: 'What it contains, and what it may contain from the kitchen'
// Optional, unless your adviser says they are required:
//   nutrition: 'Nutrition information', chef: 'Exact name of a chef listed below'
// kannada: the name in Kannada. Dishes in the desserts list below need it.
// price: a number in rupees (for example 120), or null to show no price.
// image: a photo in site/assets/img, such as photos/my-dish.jpg. Landscape (6:5) works best.
// The current photos are licensed stock photos. Replace them with photos of the real food.
export const dishes = [
  { id: 'veg-meal', category: 'veg', name: 'Banana leaf veg meal', text: 'Rice with papad and a spread of vegetarian sides.', diet: 'veg', price: null, image: 'photos/veg-meal.webp' },
  { id: 'idli-sambar', category: 'veg', name: 'Idli and sambar', text: 'Soft steamed idlis with hot sambar.', diet: 'veg', price: null, image: 'photos/idli-sambar.webp' },
  { id: 'masala-dosa', category: 'veg', name: 'Masala dosa', text: 'Crisp dosa, potato filling, sambar and chutney.', diet: 'veg', price: null, image: 'photos/masala-dosa.webp' },
  { id: 'chicken-biryani', category: 'nonveg', name: 'Chicken biryani', text: 'Spiced rice and chicken with fresh herbs.', diet: 'nonveg', price: null, image: 'photos/chicken-biryani.webp' },
  { id: 'chicken-curry', category: 'nonveg', name: 'Chicken curry', text: 'Chicken in a spiced home-style gravy.', diet: 'nonveg', price: null, image: 'photos/chicken-curry.webp' },
  { id: 'egg-curry', category: 'nonveg', name: 'Egg curry', text: 'Boiled eggs in onion and tomato gravy.', diet: 'nonveg', price: null, image: 'photos/egg-curry.webp' },
  { id: 'medu-vada', category: 'snacks', name: 'Medu vada', text: 'Crisp outside, soft inside, with chutney.', diet: 'veg', price: null, image: 'photos/medu-vada.webp' },
  { id: 'samosa', category: 'snacks', name: 'Samosa', text: 'Spiced potato in crisp pastry, with chutney.', diet: 'veg', price: null, image: 'photos/samosa.webp' },
  { id: 'onion-pakoda', category: 'snacks', name: 'Onion pakoda', text: 'Crunchy onion fritters for tea time.', diet: 'veg', price: null, image: 'photos/onion-pakoda.webp' },
  { id: 'garden-salad', category: 'salads', name: 'Garden salad', text: 'Greens with tomato, carrot and sweetcorn.', diet: 'veg', price: null, image: 'photos/garden-salad.webp' },
  { id: 'kosambari', category: 'salads', name: 'Cucumber kosambari', text: 'Fresh cucumber salad with a South Indian touch.', diet: 'veg', price: null, image: 'photos/kosambari.webp' },
  { id: 'moong-sprouts', category: 'salads', name: 'Moong sprouts', text: 'Fresh, crunchy sprouted green moong.', diet: 'veg', price: null, image: 'photos/moong-sprouts.webp' },
  { id: 'mango-pickle', category: 'pickles', name: 'Mango pickle', text: 'Mango pieces in a spicy masala.', diet: 'veg', price: null, image: 'photos/mango-pickle.webp' },
  { id: 'lemon-pickle', category: 'pickles', name: 'Lemon pickle', text: 'Tangy lemon in a warm spice mix.', diet: 'veg', price: null, image: 'photos/lemon-pickle.webp' },
  { id: 'garlic-pickle', category: 'pickles', name: 'Garlic pickle', text: 'Garlic cloves in spiced oil.', diet: 'veg', price: null, image: 'photos/garlic-pickle.webp' },
  { id: 'besan-laddu', category: 'sweets', name: 'Besan laddu', kannada: 'ಬೇಸನ್ ಲಡ್ಡು', text: 'Roasted gram flour, ghee and nuts.', diet: 'veg', price: null, image: 'photos/besan-laddu.webp' },
  { id: 'coconut-laddu', category: 'sweets', name: 'Coconut laddu', kannada: 'ತೆಂಗಿನಕಾಯಿ ಲಡ್ಡು', text: 'Soft laddus rolled in coconut.', diet: 'veg', price: null, image: 'photos/coconut-laddu.webp' },
  { id: 'gulab-jamun', category: 'sweets', name: 'Gulab jamun', kannada: 'ಗುಲಾಬ್ ಜಾಮೂನ್', text: 'Soft, golden and soaked in sugar syrup.', diet: 'veg', price: null, image: 'photos/gulab-jamun.webp' },
  { id: 'mysore-pak', category: 'sweets', name: 'Ghee Mysore pak', kannada: 'ಮೈಸೂರು ಪಾಕ್', text: 'Gram flour fudge, rich with ghee. A Karnataka favourite.', diet: 'veg', price: null, image: 'photos/mysore-pak.webp' },
  { id: 'obbattu', category: 'sweets', name: 'Obbattu', kannada: 'ಒಬ್ಬಟ್ಟು', text: 'Soft flatbread filled with jaggery and chana dal, served with ghee.', diet: 'veg', price: null, image: 'photos/obbattu.webp' },
  { id: 'semiya-payasam', category: 'sweets', name: 'Semiya payasam', kannada: 'ಶಾವಿಗೆ ಪಾಯಸ', text: 'Vermicelli slow-cooked in milk with cardamom and saffron.', diet: 'veg', price: null, image: 'photos/semiya-payasam.webp' },
  { id: 'rava-kesari', category: 'sweets', name: 'Rava kesari', kannada: 'ರವಾ ಕೇಸರಿ', text: 'Semolina roasted in ghee, with cashews and raisins.', diet: 'veg', price: null, image: 'photos/rava-kesari.webp' },
  { id: 'carrot-halwa', category: 'sweets', name: 'Carrot halwa', kannada: 'ಕ್ಯಾರೆಟ್ ಹಲ್ವಾ', text: 'Grated carrots slow-cooked in milk and ghee, topped with nuts.', diet: 'veg', price: null, image: 'photos/carrot-halwa.webp' },
  { id: 'rasmalai', category: 'sweets', name: 'Rasmalai', kannada: 'ರಸಮಲೈ', text: 'Soft paneer dumplings in chilled saffron milk.', diet: 'veg', price: null, image: 'photos/rasmalai.webp' },
];

// The big scrolling display at the top of the home page, in order.
// dish: a dish id from above. cutout: a round dish from site/assets/img/cutouts, photographed from directly above.
// word: the giant word (up to 7 letters). name: the dish name in two parts; the second is shown in italics.
// accent: the highlight colour. burst: what flies out of the dish ('rice', 'masala', 'leaf' or 'coconut'). steam: true for hot dishes.
export const courses = [
  { dish: 'chicken-biryani', cutout: 'biryani', word: 'Biryani', name: ['Chicken', 'biryani'], accent: '#f2a93b', burst: 'rice', steam: true },
  { dish: 'masala-dosa', cutout: 'masala-dosa', word: 'Dosa', name: ['Masala', 'dosa'], accent: '#e8944a', burst: 'leaf', steam: true },
  { dish: 'chicken-curry', cutout: 'chicken-curry', word: 'Curry', name: ['Chicken', 'curry'], accent: '#f2683c', burst: 'masala', steam: true },
  { dish: 'veg-meal', cutout: 'veg-meal', word: 'Oota', name: ['Banana leaf', 'veg meal'], accent: '#b5c454', burst: 'rice', steam: true },
  { dish: 'samosa', cutout: 'samosa', word: 'Samosa', name: ['Crisp', 'samosa'], accent: '#dd9a4c', burst: 'masala', steam: true },
  { dish: 'garden-salad', cutout: 'garden-salad', word: 'Salad', name: ['Garden', 'salad'], accent: '#a9cf5c', burst: 'leaf', steam: false },
  { dish: 'coconut-laddu', cutout: 'coconut-laddu-plate', word: 'Laddu', name: ['Coconut', 'laddu'], accent: '#efc08f', burst: 'coconut', steam: false },
];

// The menu list on the home page (use dish ids from above).
export const featured = ['chicken-biryani', 'masala-dosa', 'chicken-curry', 'idli-sambar', 'egg-curry', 'medu-vada', 'onion-pakoda', 'mango-pickle'];

// The desserts list on the home page (use dish ids from above).
export const desserts = ['semiya-payasam', 'rava-kesari', 'carrot-halwa', 'rasmalai', 'mysore-pak', 'obbattu', 'besan-laddu'];

// Add real chefs only, with their permission. Example:
// { name: 'Name', area: 'Vijayanagar', speciality: 'What they cook', story: 'A short story.', fssai: 'Their FSSAI number', image: 'photos/chef-name.jpg' }
export const chefs = [];

export const faqs = [
  ['Is Mani Ruchi a cloud kitchen?', 'No. Mani Ruchi is a platform that connects home chefs with food lovers. Each chef cooks in their own home kitchen.'],
  ['Can I order on this website?', 'No. You can see the menu here, but you cannot place an order. If you have a question, call us or message us on Instagram.'],
  ['Which areas do you serve?', 'We serve all of Bangalore.'],
  ['Is there an app?', 'The Mani Ruchi app is being built. Until it is ready, you can call us or message us on Instagram.'],
  ['Who can join as a home chef?', 'Homemakers, passionate cooks, retired people and anyone who loves cooking can apply.'],
];

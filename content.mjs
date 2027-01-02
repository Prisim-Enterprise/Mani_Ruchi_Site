// EDIT THIS FILE to change the website's business details and menu, then run:  npm run build

export const business = {
  // Keep true until the launch details below are complete. It asks search
  // engines not to list the site.
  preview: true,
  name: 'Mani Ruchi',
  kannada: 'ಮನಿ ರುಚಿ',
  phone: '9632964973',
  phoneIntl: '919632964973', // The same number with the country code, used for call links
  instagram: 'mani__ruchi',
  siteUrl: 'https://www.maniruchi.com', // The main domain, used for search engines and shared links. If blank, Vercel's production domain is used.

  // Legal details. Use real, checked details only. Blank details stay hidden.
  // The live site (preview: false) will not build until the required ones are filled in.
  legalName: 'Siddalinga Badiger', // Legal name on the GST registration certificate (proprietorship)
  address: '2nd Floor, No 1734, Mindspark Co-working Space, 17th Main Road, Near Vijayanagar Metro Station, MRCR Layout, Vijaya Nagar, Bengaluru, Karnataka 560040', // From the GST registration certificate
  fssai: '', // Required: Mani Ruchi's own FSSAI licence number. FSSAI's list says e-commerce food businesses need a Central licence whatever their sales, so ask your adviser which licence applies
  grievance: { name: '', designation: '', phone: '', email: '' }, // Required: name, designation, and a phone or email
  email: '', // Optional: customer support email
  gstin: '29DOUPB4425M1ZC', // From the GST registration certificate
  copyrightYear: 2026, // Year the website was first published
  policiesApproved: false, // Change to true only after the business and a lawyer approve policies.mjs
  // Change these to true only after the business has really checked them.
  claimsApproved: false, // Every claim (including in the logo), FAQ, delivery area and photo is correct, and so is the home chef guide (guide.mjs)
  complianceApproved: false, // An adviser has checked that all required seller, chef, FSSAI, food and price details are shown
  policyDate: '', // Required: date the policies were approved, for example '15 January 2027'

  areas: ['All of Bangalore (Bengaluru)'],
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

// Questions and answers, shown on the Questions page. Keep each answer true, short and complete on its own.
// home: true also shows it on the home page. Everything in 'chefs' also shows on the Become a chef page.
// link: [page file, link text] adds a link after the answer.
const vegCount = dishes.filter(d => d.diet === 'veg').length;
export const faqs = [
  { group: 'food', home: true, q: 'What is Mani Ruchi?', a: 'Mani Ruchi is a platform that connects home chefs in Bangalore (Bengaluru) with people who want homemade food. Each chef cooks in their own home kitchen. It is not a restaurant or a cloud kitchen.' },
  { group: 'food', home: true, q: 'How do I order homemade food from Mani Ruchi?', a: `Call ${business.phone} or message @${business.instagram} on Instagram. This website shows the menu, but you cannot order or pay on it. Before you agree to an order, we confirm the chef, dishes, total price, delivery charge, delivery time and payment method.` },
  { group: 'food', home: true, q: 'Which areas do you serve?', a: 'We serve all of Bangalore (Bengaluru).' },
  { group: 'food', home: true, q: 'How much does the food cost?', a: dishes.some(d => d.price != null) ? 'Prices are shown on the menu. We confirm the total price, including any delivery charge, before you agree to an order.' : 'Prices are not on the website yet. Call or message us, and we will tell you the total price and any delivery charge before you agree to an order.' },
  { group: 'food', q: 'What food is on the menu?', a: `The menu has ${dishes.length} dishes: veg meals, non-veg meals, snacks, salads, pickles, and sweets and desserts. They include idli and sambar, masala dosa, chicken biryani, Mysore pak and obbattu. A dish may not always be available.`, link: ['menu.html', 'See the menu'] },
  { group: 'food', q: 'Do you have vegetarian food?', a: `Yes. ${vegCount} of the ${dishes.length} dishes on the menu are vegetarian. Every dish has a green mark for vegetarian or a red-brown mark for non-vegetarian.` },
  { group: 'food', q: 'Do you take bulk orders?', a: 'Yes. Home chefs cook small batches and bulk orders. Call or message us with the date, the number of people and the dishes you want, and we will check what is possible.' },
  { group: 'food', q: 'What should I do if I have a food allergy?', a: 'Tell us every time you order, and check the ingredients with us before you agree. Home kitchens may handle nuts, milk, wheat, soy, sesame, egg, fish and shellfish. Do not order if you cannot get the information you need to eat safely.' },
  { group: 'food', q: 'Can I cancel an order?', a: 'You can cancel free of charge before your order is confirmed. After that, contact us as soon as possible, because the chef may have started cooking. We explain any cancellation charge before you confirm.', link: ['refunds.html', 'Read about cancellations and refunds'] },
  { group: 'food', q: 'Is there a Mani Ruchi app?', a: 'The Mani Ruchi app is being built. Until it is ready, you can call us or message us on Instagram.' },
  { group: 'chefs', home: true, q: 'Who can join as a home chef?', a: 'Homemakers, passionate cooks, retired people and anyone who loves cooking can apply. You cook in your own kitchen and choose your own dishes and timings.', link: ['join.html', 'Become a home chef'] },
  { group: 'chefs', q: 'How do I join Mani Ruchi as a home chef?', a: `Apply online on the Become a home chef page. Sign in with your mobile number, fill in your kitchen details, upload your documents and pay the one-time registration fee. Our team then reviews your application. For help, call ${business.phone} or message @${business.instagram} on Instagram.`, link: ['join.html', 'Become a home chef'] },
  { group: 'chefs', q: 'Do home chefs need FSSAI registration?', a: 'Yes. Anyone who makes food to sell must register with FSSAI or hold a licence. Registration covers yearly sales of up to ₹1.5 crore and costs ₹100 a year. Caterers need a State licence instead, even with small sales.', link: ['home-chef-guide.html', 'Read the home chef guide'] },
  { group: 'chefs', q: 'Who delivers the food?', a: 'Mani Ruchi takes care of delivery. The chef does the cooking.' },
  { group: 'chefs', q: 'How much can a home chef earn?', a: 'It depends on your prices, your costs and how many orders you cook. Before you start, ask us how much you are paid for each order, when you are paid, and whether there are any charges.' },
];

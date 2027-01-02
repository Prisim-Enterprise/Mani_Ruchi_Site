# Mani Ruchi website

To view the website on your computer, run `npm start` and open http://localhost:3000. Opening the files in `site/` directly will not work, because links use clean addresses such as `/menu`.

## Change the content
1. Edit business details, areas, categories, dishes, prices, chefs and FAQs in `content.mjs`. The legal policies are in `policies.mjs`, the home chef guide's sources and pricing example are in `guide.mjs`, and other page text is in `build.mjs`.
2. Put food photos in `site/assets/img/photos/` (landscape, about 1080 x 900). Put round dishes with transparent backgrounds in `site/assets/img/cutouts/`. Then use their names in `content.mjs`, for example `photos/my-dish.jpg`. The other home page pictures, the dish at the top of each page, and the Chefs and About photos are set in `build.mjs`.
3. Run `npm run build` in this folder. Node.js 22 is required, but there is nothing to install.

Do not edit the `.html` files in `site/`. Each build replaces them. The build also replaces `robots.txt` and `sitemap.xml`. Styles are in `site/assets/style.css`. The code for the phone navigation and menu filters is in `site/assets/app.js`. The scroll animations are in `site/assets/motion.js`. `site/assets/boot.js` turns them on before the page is drawn, and leaves them off for visitors who ask their device for reduced motion. Those visitors, and visitors without JavaScript, see a still version of every section. Keep that version and the "Pause animations" button working.

The dishes that take turns at the top of the home page are the `courses` in `content.mjs`. Each one has a round cut-out, a giant word, a highlight colour and a set of ingredients that fly out. Use only round dishes photographed from directly above, cut out to the edge of the plate. The home page menu list is `featured` and the desserts list is `desserts`, both in `content.mjs`. Every dish in `desserts` needs a `kannada` name, which shows when someone points at it.

The fonts are in `site/assets/fonts/`, with their licences. They are set at the top of `style.css`, and `build.mjs` loads the two main ones early. If you change a font file, give it a new name, because browsers keep fonts for a year.

`vercel.json` blocks styles written inside the HTML (`style="..."`), so put styles in `style.css` or set them from `motion.js`.

The menu is for viewing only. Visitors cannot order on the website. They can call or use Instagram instead. Home chefs can apply online in the chef registration portal (see below).

## Chef registration portal
Home chefs apply at `/join/register`. The "Start your application" button on the Become a chef page (`/join`) opens it. There they fill in their details, upload documents, pay the registration fee through Razorpay and download a tax invoice. No sign-in is asked for while the backend has `PORTAL_GUEST_REGISTRATION=true`; without it the portal asks for a mobile number and OTP. Applications appear in the Mani Ruchi admin portal.

- The portal is written in the `Verification_Portal` repository (`maniruchi/Verification_Portal`). `portal/chef-registration.html` and `portal/assets/` here are copies of its page and images. Do not edit the copies.
- To publish a new version of the portal, copy `Mani ruchi chef registration portal.html` to `portal/chef-registration.html`, copy any changed images from `portal-assets/` to `portal/assets/`, then run `npm run build`.
- The page keeps its styles and code inside one file and loads Google Fonts. This site allows neither, so the build moves the styles to `site/assets/portal/portal.css` and the code to `site/assets/portal/portal.js`, and uses the fonts hosted here. The build stops with a message if the page is not in the shape it expects.
- The portal talks to the backend at `https://api.maniruchi.com/api`. The backend must allow `https://www.maniruchi.com` and `https://maniruchi.com` in its CORS settings, with credentials, and must have the Razorpay keys set.
- `vercel.json` has separate security headers for `/join/register`. They allow the backend, Razorpay's payment window, the invoice PDF code from `cdnjs.cloudflare.com`, photo previews, `style="..."` in the page and the "Use my current location" button. If the portal starts using another outside service, add it there. One entry is the hash of a small style that Razorpay's code adds to the page. If Razorpay changes it, the browser console shows a blocked style with a new hash: replace the old hash with it.
- Search engines are asked not to list the portal. The page to find is `/join`.
- `npm start` cannot test the portal's sign-in, because on `localhost` the portal looks for the backend on port 3000, which `npm start` also uses. Run the backend on port 3000 and serve this folder's `public/` on another port.
- The Privacy policy in `policies.mjs` does not yet describe what the portal collects (ID and address proofs, FSSAI and bank details, photos, location and payment through Razorpay). Add this before the policy is approved.

## Photos
Smaller copies of the current photos are in `site/assets/img/small/`. If you replace a photo, the site uses your new full-size photo until smaller copies are made, so keep new photos small (under about 200 KB). The picture shown when someone shares a link is `site/assets/img/share.jpg` (1200 x 630). It shows the logo and a stock photo, so replace it if either changes.

Except for the gulab jamun photo, the current photos are licensed stock photos, not Mani Ruchi food. The gulab jamun photo was supplied for this site. Its source and licence are not known, and its entry on the Photo credits page says so. When you know them, fill in the details of the "Gulab jamun" entry in `photo-credits.mjs`. The sources and licences of the other photos are also in `photo-credits.mjs`, which creates the Photo credits page. Keep the credit for every CC BY photo you use. Remove a credit only when its photo, and any cut-out made from it, is no longer used.

## Search engines
- Each page's title and description are the second and third values passed to `page()` in `build.mjs`. Keep titles under about 60 characters and descriptions under about 155.
- The structured data (business, website, page, breadcrumbs and menu) is made from `content.mjs`. Prices appear in it when you add them. It describes Mani Ruchi as an organisation, not a restaurant.
- The Questions page also gives its questions and answers to search engines as structured data, and `llms.txt` is a plain summary of the site for AI tools. Both are made from `content.mjs` in each build, so do not edit `site/llms.txt`. `vercel.json` keeps `llms.txt` itself out of search results.
- While `preview: true` is set, every page asks search engines not to list it and there is no `sitemap.xml`. Both change by themselves when you set `preview: false`.
- After launch, add the site to Google Search Console and submit `https://www.maniruchi.com/sitemap.xml`.
- The home chef guide states FSSAI rules and shows the date they were checked. Read the sources in `guide.mjs` again before launch and every few months. Correct the guide in `build.mjs` and the FSSAI answer in `content.mjs`, then update the date.
- Browsers keep photos for a day. If you replace a photo and need everyone to see it at once, give it a new file name.

## Before launch
- The gulab jamun photo is already on the website. Confirm that Mani Ruchi took it or has permission to use it, then complete its entry in `photo-credits.mjs`. The current entry does not give permission. If there is no permission, replace `gulab-jamun.webp` in both `photos/` and `cutouts/`. The supplied picture was only 475 x 500, so use a larger original if you have one.
- Replace the stock photos with photos of the real food. This matters most on the menu, so customers are not misled.
- Add real prices or keep `price: null` to show no price. Add checked `ingredients` and `allergens` to each dish. Never guess allergens.
- If you have a sharper original logo (SVG, PDF, AI or a large PNG), use it to replace the current images. The supplied image is slightly blurred. `brand/logo-transparent.png` is the cleaned version.
- Confirm the logo claims: "Freshly prepared", "Healthy & tasty" and "100% homemade".
- Confirm every claim with the business: verified chefs, clean kitchens, hygienic food, small batches, bulk orders and no reheating.
- Confirm the delivery areas and their spellings, the contact details, the FAQ answers and the home chef guide.
- When every claim, photo, area and FAQ is confirmed, set `claimsApproved: true`.
- Ask a lawyer or compliance adviser to confirm the business structure and rules that apply, including the e-commerce, FSSAI and privacy rules. Ask a CA about GST.
- Add the legal name, address, Mani Ruchi's FSSAI number and grievance officer details to `content.mjs`. Add the GSTIN if there is one.
- Show each home chef's FSSAI number, seller details and dish-level food information where required. Show ingredients, allergens and, where applicable, nutrition information before customers confirm an order. Dishes can also have `nutrition` and `chef`. When your adviser confirms that everything required is shown, set `complianceApproved: true`.
- Decide the cancellation charges, refund times, how long details are kept, and who handles complaints and privacy requests. Make sure the team can do everything the policies promise.
- Have the business and a lawyer review `policies.mjs`. Then set `policiesApproved: true` and add `policyDate`.
- The live build checks that the required fields are filled in. It cannot check that they are correct or that every law is being followed.
- Check that `siteUrl` in `content.mjs` is still the main domain. It is `https://www.maniruchi.com`, because Vercel sends `maniruchi.com` there. If you change the main domain in Vercel, change `siteUrl` too.
- Set `preview: false` in `content.mjs`, then run `npm run build`.
- On a phone, check the menu filters, call links and Instagram links.

## Put it on Vercel
`vercel.json` sets the build command, the `public` folder, the clean addresses and the security headers. Page addresses do not show `.html`, and old `.html` links are sent to the clean address. Each build copies the finished site from `site/` to `public/`, which is what Vercel publishes. Do not edit `public/`. Leave the Root Directory blank.

- **Preview:** run `vercel deploy --environment=preview`, or push to a Git branch that is not the production branch. Turn on Deployment Protection to limit who can open it.
- **Live:** run `vercel deploy --prod`, or push to the production branch. While `preview: true` is set, production shows the full website with its menu and draft policy notices, and asks search engines not to list it. This is not the full launch. Complete everything above, then set `preview: false`.
- For the full launch, make a new production deployment instead of promoting an old preview, so that the launch checks run.
- If you add analytics, outside images or other outside services, update the `Content-Security-Policy` in `vercel.json` and the Privacy policy.
- Use a paid Vercel plan. The terms limit the free Hobby plan to personal or non-commercial use.

On another web host, upload only the contents of the `site/` folder, and set the same clean addresses, security headers and `404.html` page there.

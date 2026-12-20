# SafeScan

# Description

SafeScan is a web application that lets people check whether a food product contains anything you are allergic to or are trying to avoid. People with food allergies often have to read long ingredient labels in small print while shopping. Allergens may also be hidden behind complicated or unfamiliar names, and warning labels may be easy to miss. I wanted to make that process faster and easier, so with SafeScan you can save a list of things to avoid, and then you can type in a product's barcode number or name to see right away if it's okay for you.

The app has five pages. On the Check page you can input a barcode or search by a product name, and the search results are sorted so that products with the most information on allergens, traces, and ingredients show up first. When you pick a product, the result card shows a picture of the product (if there is one), whether it's safe or not with further indications with green or red, what it contains and may contain traces of from your list, the full ingredients list, and the product's barcode. If any information is missing, a "Beware" box warns you to check the label. In the My List section you can select from 14 common allergens or type in your own, with suggestions in case of misspelling. History shows what you've checked for in the past and a chart of what's gotten flagged the most. About and Help just explain the app and how to use it.

I wanted this to be a truly functional web application, so each browser (user) gets a random ID number when they first enter the website. This is so your allergen list and history data are saved and will be there the next time you use this web application. The data comes from Open Food Facts, which is a free, crowd-sourced database containing over 3 million entries on different food products. Because of this some information is missing or may be inaccurate and products should still be double checked. 

The link to the site is https://allergen-scanner-silk.vercel.app/

# Target Browsers

SafeScan was designed to be used on any browser so desktop and mobile browsers should be able to use SafeScan effectively. For desktop this means browsers such as Chrome, Firefox, and Safari, and for phones Chrome and Safari should work as well. The pages have been designed to refit the screens accordingly and it has been tested on Chrome for windows, and Safari for iOS. Other browsers have not been tested yet though.

# Developer Manual

# a. Installing the Application and Dependencies

You will need Node.js 22 or newer, Github, and a free Supabase account, and a free vercel account.

1. Install Node.js 22 or newer from nodejs.org.
   ```
   node -v
   ```
2. Clone the repository and move into it:
   ```
   git clone https://github.com/danielh9911/SafeScan.git
   cd SafeScan
   ```
3. Install dependencies
   ```
   npm install
   ```
4. Create a new project in Supabase and open its SQL Editor. Paste in the contents of `supabase/schema.sql`, and run it. This creates the preferences and scans tables. Only run this on a new project.
5. Create a file named `.env` in the allergen-scanner folder with your Supabase project URL and secret key. The URL will be on the project homepage under the project name, the secret key can be found under Project Settings > API keys. Paste below into the `.env` and replace the brackets with the corresponding values. The secret key gives full access to the database, so `.env` must be listed in `.gitignore` and should never be committed or shared.
   ```
   SUPABASE_URL={supabase URL}
   SUPABASE_KEY={your secret key}
   ```

# b. Running the Application On Your Own Computer

Run the following in the main project folder:

```
npm start
```

Then open http://localhost:3000 in your browser.

## On a Server (Vercel)

1. Install the Vercel command line tool and log in (makes it easier to deploy code):
   ```
   npm install -g vercel
   vercel login
   ```
2. In Vercel, create a new project and link your github with the repository, or select the allergen-scanner folder. 
3. In the Vercel dashboard, open the project's Settings > Environment Variables and add `SUPABASE_URL` and `SUPABASE_KEY` with the same values as your `.env` file.
4. First time link to project/deployment
   ```
   vercel --prod
   ```
   The first time you run this command, it will ask a few questions to link the folder to Vercel. When it asks to link to an existing project, answer yes, and pick the project you made in step 2. This will create a 
   `.vercel` folder, which is ignored by Git. After setting up, `vercel --prod` deploys right away to vercel and is much faster than 3 separate commands to upload to Github.

On Windows, PowerShell can block the `vercel` and `npm` commands from running, so you may need to type `vercel.cmd` and `npm.cmd` instead. Also, if you just installed Node.js, close and reopen your terminal (including VS Code) before running these commands, or the terminal won't be able to find them.

# c. Running Tests

All testing has been done by hand, adding automated tests is one of the first things I wanted to add later on. These are some manual tests you can perform though.

1. Go to the most recent deployment on vercel and click the domain.
2. In My List, select a few allergens, and type a misspelled word such as "sesme" and press add to make sure "Did you mean sesame?" appears. Then reload the page and make sure they are still selected.
3. In Check, search for a barcode or product name and check for the list of results with pictures and tags appears, and that clicking one opens its result card.
4. In History, make sure the checks you did appear in the list and in the chart.

# d. API Endpoints

All endpoints return JSON. Every endpoint except search reads the visitor ID from the `sendVisitorId` request header. 

`/api/preferences`: GET, Reads the visitor's avoid list from Supabase

`/api/preferences`: POST, Saves the visitor's avoid list to Supabase

`/api/history`: GET, Reads the visitor's 50 most recent checks from Supabase

`/api/product/:barcode`: GET, Looks up a product on Open Food Facts, checks it against the avoid list, and saves the check to History

`/api/search?q=...`: GET, Searches Open Food Facts by product name

# e. Known Bugs and Limitations

- No automated tests: Everything has been tested by hand, so changing something could break the web application and not be noticed.
- Lists are tied to one browser: Since there is no login, clearing data, switching browsers, or switching devices starts a new, empty list.
- Open Food Facts data can be incomplete or wrong: It is crowd sourced, so some products are missing allergens, traces, or ingredients.
- Name search only shows the 20 most-scanned matches: The exact product someone is looking for may not show up, even though it can still be found by its barcode.
- Name search depends on a separate Open Food Facts service: Might be down, but when that happens, searching by barcode still works.
- Some barcodes can't be displayed: A handful of products have barcode numbers with a bad check digit, so JsBarcode can't draw them.
- "Did you mean...?": Only knows the suggestion list, more can be added in the future.

# Road-Map for Future Development

- Add automated tests
- Add optional accounts with Supabase so information is secured between browsers
- Barcode scanning with the phone camera, which was removed because it was not working
- Add a way to delete items from History

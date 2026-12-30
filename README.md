# Ride-Sharing Exploratory Analysis

**Ride-Sharing Exploratory Analysis turns every ride into a dot, answers simple questions about the rides, and checks whether the data can be trusted.**

### [Open the live website](https://scarlet-rave.github.io/Ride-Sharing-Exploratory-Analysis/)

No installation or account is required, and your files stay in your browser.

Choose a question and the dots move into a new chart, with the answer in one or two sentences. The website opens with 650 made-up rides, so you can try it immediately.

> Improved version, built in 2026. The original was an Undergraduate group project completed in March 2025.

## Screenshots

The screenshots use made-up sample rides.

![The Explore page, with one dot for each ride, grouped by hour](docs/screenshots/time.png)

![The fare question, with distance and fare for each ride](docs/screenshots/fare.png)

![The Data check page, showing that most weekdays in the original data are wrong](docs/screenshots/data-check.png)

## Main features

- Answers five questions about time, day, fare, vehicle and rating
- Shows every ride as a dot that can be read on its own
- Filters the rides by days, vehicle and traffic
- Shows the numbers behind each chart, including correlations with the fare
- Runs five checks that show whether data looks real
- Opens your own CSV file without uploading it

## How to use it

1. Choose a question at the bottom: **Time**, **Day**, **Fare**, **Vehicle** or **Rating**.
2. Point at a dot, or tap it, to read that ride. Press **Show the numbers** for a table.
3. Open **Data check** to compare the original data with the new sample.
4. Open **My data** to use your own CSV file. It needs a date with a time, a distance and a fare.

With a keyboard, select the chart and use the arrow keys to read single rides.

## What the data check found

The original spreadsheet had no missing values, but it was filled in with random numbers. Its formulas are still in the file.

| Check | Result in the original 650 rides |
| --- | --- |
| Distance | From 251 to 12,204 miles, and none fits its own pickup and drop-off points |
| Weekday | Only 91 match the date |
| Fare | Always exactly 20 plus 0.10 for each mile |
| Night | 27% start between midnight and 6 am, about as many as an even spread would give |

So its charts say nothing about real passengers. Only these totals are used here. The original file is not included.

## What is new in this version

The first version was an R script that checked for missing values and drew five charts.

- **Added:** Moving dots, written answers, filters, the data check, your own CSV files and a phone layout.
- **Corrected:** The data is now tested before anything is concluded from it.
- **Kept:** The questions about fares, vehicles, ratings, traffic and correlations.
- **Removed:** The original data, because it was random and its source is not recorded.

## Important notes

- The sample rides, city and prices are invented. Simple rules created the patterns on purpose.
- The answers show what goes together in the data. They do not prove what causes it.
- Files with more than 2,000 rides are reduced to 2,000 random ones.
- Your own file is kept only until you close the browser tab.

## Project structure

| Section | File Location |
| --- | --- |
| Colours and layout | `css/app.css` |
| Sample rides and reading CSV files | `js/data.js` |
| Answers and data checks | `js/stats.js` |
| Drawing and moving the dots | `js/dots.js` |
| Pages and buttons | `js/app.js` |
| Tests | `tests/` |

## Run the project locally

**Requirements:** Node.js 22 or newer.

```bash
git clone https://github.com/Scarlet-Rave/Ride-Sharing-Exploratory-Analysis.git
cd Ride-Sharing-Exploratory-Analysis
npm start
```

Then open http://localhost:4790 in your browser. Run `npm test` to test the calculations.

To test the pages as well, run `npm install` once and then `npm run test:browser`. This requires Google Chrome.

Any change on the `main` branch updates the live website automatically.

**Built with:** HTML, CSS and JavaScript. Playwright is used for testing.

**Credits and usage:** The [Hanken Grotesk](fonts/HankenGrotesk-OFL.txt) font is used under the SIL Open Font License. This project does not have an open-source license yet.

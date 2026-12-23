// Takes screenshots of the running TaskBoard UI with Selenium.
//   node app-shots.js <baseUrl> <prefix>
const path = require('path');
const fs = require('fs');
const { Builder, By, until } = require(path.join(__dirname, '..', 'selenium-tests', 'node_modules', 'selenium-webdriver'));
const chrome = require(path.join(__dirname, '..', 'selenium-tests', 'node_modules', 'selenium-webdriver', 'chrome'));

const [base, prefix] = process.argv.slice(2);
const OUT = path.join(__dirname, '..', 'screenshots');

(async () => {
  const opts = new chrome.Options().addArguments('--headless=new', '--window-size=1366,860', '--hide-scrollbars');
  const b = new Builder().forBrowser('chrome').setChromeOptions(opts);
  if (process.env.CHROMEDRIVER) b.setChromeService(new chrome.ServiceBuilder(process.env.CHROMEDRIVER));
  const d = await b.build();
  const save = async (n) => { fs.writeFileSync(path.join(OUT, `${prefix}-${n}.png`), await d.takeScreenshot(), 'base64'); console.log('saved', `${prefix}-${n}.png`); };
  try {
    await d.get(base);
    await d.wait(until.elementTextContains(d.findElement(By.id('api-status')), 'API online'), 15000);
    await d.wait(async () => (await d.findElements(By.css('.card'))).length > 0, 15000);
    await save('board');
    await d.findElement(By.id('nav-about')).click();
    await d.wait(until.elementTextIs(d.findElement(By.id('st-database')), 'connected'), 15000);
    await save('status');
    await d.get(`${base}/api/health`);
    await save('api-health');
    await d.get(`${base}/api/tasks`);
    await save('api-tasks');
  } finally { await d.quit(); }
})();

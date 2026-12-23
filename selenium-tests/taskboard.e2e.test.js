// Selenium end-to-end tests for TaskBoard.
// Run:  BASE_URL=http://localhost:8080 npm test      (HEADLESS=1 for no window)
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { Builder, By, until } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');

const BASE_URL = process.env.BASE_URL || 'http://localhost:8080';
const TITLE = `Selenium task ${Date.now()}`;
let driver;

before(async () => {
  const opts = new chrome.Options().addArguments('--window-size=1366,900');
  if (process.env.HEADLESS) opts.addArguments('--headless=new', '--no-sandbox', '--disable-dev-shm-usage');
  const builder = new Builder().forBrowser('chrome').setChromeOptions(opts);
  // Optional explicit chromedriver path (otherwise Selenium Manager finds one)
  if (process.env.CHROMEDRIVER) builder.setChromeService(new chrome.ServiceBuilder(process.env.CHROMEDRIVER));
  driver = await builder.build();
});

after(async () => { if (driver) await driver.quit(); });

test('TC1 - Homepage loads with title and three board columns', async () => {
  await driver.get(BASE_URL);
  assert.strictEqual(await driver.getTitle(), 'TaskBoard');
  const heading = await driver.findElement(By.id('app-title')).getText();
  assert.strictEqual(heading, 'TaskBoard');
  const columns = await driver.findElements(By.css('.column'));
  assert.strictEqual(columns.length, 3);
});

test('TC2 - Frontend reaches backend API and database (health badge)', async () => {
  const badge = await driver.findElement(By.id('api-status'));
  await driver.wait(until.elementTextContains(badge, 'API online'), 10000);
  assert.match(await badge.getText(), /DB connected/);
  // seeded tasks from PostgreSQL are rendered
  await driver.wait(async () => (await driver.findElements(By.css('.card'))).length > 0, 10000);
});

test('TC3 - Form validation: empty title shows an error', async () => {
  await driver.findElement(By.id('task-title')).clear();
  await driver.findElement(By.id('add-task-btn')).click();
  const err = await driver.findElement(By.id('form-error'));
  await driver.wait(until.elementTextContains(err, 'required'), 5000);
  assert.strictEqual(await err.getText(), 'Task title is required.');
});

test('TC4 - Create a task: it appears in the To Do column', async () => {
  await driver.findElement(By.id('task-title')).sendKeys(TITLE);
  await driver.findElement(By.id('task-desc')).sendKeys('Created by Selenium WebDriver');
  await driver.findElement(By.css('#task-priority option[value="high"]')).click();
  await driver.findElement(By.id('add-task-btn')).click();
  const xpath = `//ul[@id="col-todo"]//span[@class="card-title" and text()="${TITLE}"]`;
  const el = await driver.wait(until.elementLocated(By.xpath(xpath)), 10000);
  assert.ok(await el.isDisplayed());
});

test('TC5 - Button behaviour: move task To Do -> In Progress -> Done', async () => {
  const cardXpath = (col) => `//ul[@id="${col}"]//li[.//span[text()="${TITLE}"]]`;
  let card = await driver.findElement(By.xpath(cardXpath('col-todo')));
  await card.findElement(By.css('.btn-move')).click();
  card = await driver.wait(until.elementLocated(By.xpath(cardXpath('col-in-progress'))), 10000);
  await card.findElement(By.css('.btn-move')).click();
  card = await driver.wait(until.elementLocated(By.xpath(cardXpath('col-done'))), 10000);
  assert.ok(await card.isDisplayed());
});

test('TC6 - Navigation: System Status page shows DB connection', async () => {
  await driver.findElement(By.id('nav-about')).click();
  const db = await driver.findElement(By.id('st-database'));
  await driver.wait(until.elementTextIs(db, 'connected'), 10000);
  assert.strictEqual(await driver.findElement(By.id('st-dbname')).getText(), 'taskboard');
  await driver.findElement(By.id('nav-board')).click();
  assert.ok(await driver.findElement(By.id('view-board')).isDisplayed());
});

test('TC7 - Delete the task created by the test', async () => {
  const cardXpath = `//ul[@id="col-done"]//li[.//span[text()="${TITLE}"]]`;
  const card = await driver.findElement(By.xpath(cardXpath));
  await card.findElement(By.css('.btn-delete')).click();
  await driver.wait(async () => (await driver.findElements(By.xpath(cardXpath))).length === 0, 10000);
});

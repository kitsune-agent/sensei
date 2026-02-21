const express = require('express');
const app = express();

// This is a really long file with lots of stuff
app.get('/', (req, res) => {
  const data = fetchData();
  res.json(data);
});

function fetchData() {
  return { message: 'hello' };
}

function processData(data) {
  return data;
}

function handleError(err) {
  console.error(err);
}

module.exports = app;

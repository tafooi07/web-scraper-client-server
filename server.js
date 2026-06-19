const express = require('express');
const cors = require('cors');
const http = require('http');
const https = require('https');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Хранилище ключевых слов и URL
const keywordMap = {
  'news': [
    'https://en.wikipedia.org/wiki/Main_Page',
    'https://news.ycombinator.com',
    'https://www.bbc.com/news'
  ],
  'weather': [
    'https://en.wikipedia.org/wiki/Weather',
    'https://www.weather.com'
  ],
  'tech': [
    'https://en.wikipedia.org/wiki/Technology',
    'https://techcrunch.com',
    'https://www.theverge.com'
  ],
  'sports': [
    'https://en.wikipedia.org/wiki/Sport',
    'https://www.espn.com'
  ],
  'science': [
    'https://en.wikipedia.org/wiki/Science',
    'https://www.nature.com'
  ]
};

// Получить список URL по ключевому слову
app.get('/api/urls/:keyword', (req, res) => {
  const keyword = req.params.keyword.toLowerCase();
  const urls = keywordMap[keyword];
  
  if (!urls) {
    return res.status(404).json({ error: 'Keyword not found' });
  }
  
  res.json({ keyword, urls });
});

// Получить список всех ключевых слов
app.get('/api/keywords', (req, res) => {
  res.json(Object.keys(keywordMap));
});

// Скачать контент по URL
app.get('/api/download', (req, res) => {
  const url = req.query.url;
  
  if (!url) {
    return res.status(400).json({ error: 'URL is required' });
  }
  
  try {
    const protocol = url.startsWith('https') ? https : http;
    
    const request = protocol.get(url, (response) => {
      if (response.statusCode >= 400) {
        return res.status(response.statusCode).json({ 
          error: `HTTP error: ${response.statusCode}` 
        });
      }
      
      const contentType = response.headers['content-type'] || 'text/html';
      const contentLength = response.headers['content-length'];
      
      let data = '';
      let received = 0;
      
      response.on('data', (chunk) => {
        data += chunk;
        received += chunk.length;
      });
      
      response.on('end', () => {
        res.json({
          url,
          contentType,
          size: contentLength ? parseInt(contentLength) : received,
          received,
          content: data
        });
      });
      
      response.on('error', (err) => {
        res.status(500).json({ error: err.message });
      });
    });
    
    request.on('error', (err) => {
      res.status(500).json({ error: err.message });
    });
    
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
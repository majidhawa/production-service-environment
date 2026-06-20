const express = require('express');
const axios = require('axios');

const app = express();
const PORT = 3003;

app.use(express.json());

function log(event) {
  console.log(JSON.stringify({
    timestamp: new Date().toISOString(),
    service: 'service-c',
    ...event
  }));
}

app.get('/health', (req, res) => {
  log({ event: 'health_check', status: 'ok' });
  res.json({ service: 'service-c', status: 'healthy' });
});

app.post('/process', async (req, res) => {
  const requestId = req.headers['x-request-id'] || req.body.requestId || 'missing-request-id';

  log({
    event: 'request_received_from_service_b',
    requestId,
    status: 'started'
  });

  try {
    const callbackResponse = await axios.post(
      'http://service-a.internal:3001/callback',
      {
        message: 'Processing complete from Service C',
        requestId,
        originalRequest: req.body
      },
      {
        headers: {
          'x-request-id': requestId
        }
      }
    );

    log({
      event: 'callback_sent_to_service_a',
      requestId,
      status: 'success'
    });

    res.json({
      service: 'service-c',
      message: 'Service C processed request and called back Service A',
      requestId,
      callbackResponse: callbackResponse.data
    });
  } catch (error) {
    log({
      event: 'callback_to_service_a_failed',
      requestId,
      status: 'error',
      error: error.message
    });

    res.status(500).json({
      service: 'service-c',
      requestId,
      error: 'Failed to call back Service A',
      details: error.message
    });
  }
});

app.use((req, res) => {
  res.status(404).json({
    service: 'service-c',
    error: 'Endpoint not found'
  });
});

app.listen(PORT, '127.0.0.1', () => {
  log({
    event: 'service_started',
    status: 'ok',
    port: PORT
  });
});

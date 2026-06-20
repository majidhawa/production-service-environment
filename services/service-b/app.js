const express = require('express');
const axios = require('axios');

const app = express();
const PORT = 3002;

app.use(express.json());

function log(event) {
  console.log(JSON.stringify({
    timestamp: new Date().toISOString(),
    service: 'service-b',
    ...event
  }));
}

app.get('/health', (req, res) => {
  log({ event: 'health_check', status: 'ok' });
  res.json({ service: 'service-b', status: 'healthy' });
});

app.post('/process', async (req, res) => {
  const requestId = req.headers['x-request-id'] || 'missing-request-id';

  log({
    event: 'request_received_from_service_a',
    requestId,
    status: 'started'
  });

  try {
    const responseFromC = await axios.post(
      'http://service-c.internal:3003/process',
      {
        message: 'Request forwarded from Service B',
        originalRequest: req.body
      },
      {
        headers: {
          'x-request-id': requestId
        }
      }
    );

    log({
      event: 'service_c_response_received',
      requestId,
      status: 'success'
    });

    res.json({
      service: 'service-b',
      message: 'Service B processed request and called Service C',
      requestId,
      serviceCResponse: responseFromC.data
    });
  } catch (error) {
    log({
      event: 'service_c_call_failed',
      requestId,
      status: 'error',
      error: error.message
    });

    res.status(500).json({
      service: 'service-b',
      requestId,
      error: 'Failed to call Service C',
      details: error.message
    });
  }
});

app.use((req, res) => {
  res.status(404).json({
    service: 'service-b',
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

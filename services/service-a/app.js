const express = require('express');
const axios = require('axios');
const { randomUUID } = require('crypto');

const app = express();
const PORT = 3001;

app.use(express.json());

function log(event) {
  console.log(JSON.stringify({
    timestamp: new Date().toISOString(),
    service: 'service-a',
    ...event
  }));
}

app.get('/health', (req, res) => {
  log({ event: 'health_check', status: 'ok' });

  res.json({
    service: 'service-a',
    status: 'healthy'
  });
});

app.post('/start', async (req, res) => {
  const requestId = req.headers['x-request-id'] || randomUUID();

  log({
    event: 'received_user_request',
    requestId,
    status: 'started'
  });

  try {
    const responseFromB = await axios.post(
      'http://service-b.internal:3002/process',
      {
        message: 'Request started by Service A',
        originalRequest: req.body
      },
      {
        headers: {
          'x-request-id': requestId
        }
      }
    );

    log({
      event: 'service_b_response_received',
      requestId,
      status: 'success'
    });

    res.json({
      service: 'service-a',
      requestId,
      message: 'Request completed through Service B and Service C',
      serviceBResponse: responseFromB.data
    });
  } catch (error) {
    log({
      event: 'service_b_call_failed',
      requestId,
      status: 'error',
      error: error.message
    });

    res.status(500).json({
      service: 'service-a',
      requestId,
      error: 'Failed to complete request',
      details: error.message
    });
  }
});

app.post('/callback', (req, res) => {
  const requestId = req.headers['x-request-id'] || req.body.requestId || 'missing-request-id';

  log({
    event: 'callback_received_from_service_c',
    requestId,
    status: 'success'
  });

  res.json({
    service: 'service-a',
    message: 'Callback received from Service C',
    requestId,
    received: req.body
  });
});

app.use((req, res) => {
  const requestId = req.headers['x-request-id'] || randomUUID();

  log({
    event: 'invalid_endpoint',
    requestId,
    method: req.method,
    path: req.path,
    status: 'not_found'
  });

  res.status(404).json({
    service: 'service-a',
    requestId,
    error: 'Endpoint not found'
  });
});

app.listen(PORT, '0.0.0.0', () => {
  log({
    event: 'service_started',
    status: 'ok',
    port: PORT
  });
});

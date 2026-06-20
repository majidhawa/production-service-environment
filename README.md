# Production Service Environment

## Project Overview

This project implements a production-style service environment consisting of three independent Node.js services managed by systemd and exposed through an Nginx reverse proxy.

The system demonstrates:

* Linux service management
* Service discovery
* Reverse proxies
* Structured logging
* Request tracing
* Network security
* Service dependency management
* Production troubleshooting

---

# Architecture

## Services

| Service   | Port | Purpose                     |
| --------- | ---- | --------------------------- |
| Service A | 3001 | Public application service  |
| Service B | 3002 | Internal processing service |
| Service C | 3003 | Internal callback service   |
| Nginx     | 80   | Public entry point          |

## Request Flow

Client

↓

Nginx

↓

Service A

↓

Service B

↓

Service C

↓

Service A (Callback)

---

# Service Discovery

Services communicate using hostnames rather than hardcoded IP addresses.

Configured in:

```text
/etc/hosts
```

Entries:

```text
127.0.0.1 service-a.internal
127.0.0.1 service-b.internal
127.0.0.1 service-c.internal
```

Examples:

```text
http://service-b.internal:3002
http://service-c.internal:3003
http://service-a.internal:3001
```

### Name Resolution

Linux resolves the service names through the `/etc/hosts` file.

### Troubleshooting Discovery Failures

Verify:

```bash
getent hosts service-a.internal
getent hosts service-b.internal
getent hosts service-c.internal
```

Check:

```bash
cat /etc/hosts
```

---

# Network Security

Only Service A is publicly accessible.

| Service   | Accessibility        |
| --------- | -------------------- |
| Nginx     | Public               |
| Service A | Public through Nginx |
| Service B | Internal only        |
| Service C | Internal only        |

Verification:

```bash
sudo ss -tulpn
```

Expected:

```text
0.0.0.0:80
0.0.0.0:3001
127.0.0.1:3002
127.0.0.1:3003
```

---

# Installation

Install dependencies:

```bash
sudo apt update
sudo apt install -y nodejs npm nginx
```

Install service dependencies:

```bash
cd services/service-a
npm install

cd ../service-b
npm install

cd ../service-c
npm install
```

---

# Operation

## Start Services

```bash
sudo systemctl start production-service-c
sudo systemctl start production-service-b
sudo systemctl start production-service-a
```

## Stop Services

```bash
sudo systemctl stop production-service-a
sudo systemctl stop production-service-b
sudo systemctl stop production-service-c
```

## Restart Services

```bash
sudo systemctl restart production-service-a
sudo systemctl restart production-service-b
sudo systemctl restart production-service-c
```

## Check Status

```bash
systemctl status production-service-a
systemctl status production-service-b
systemctl status production-service-c
```

---

# Validation

Health Checks:

```bash
curl localhost/health
```

Full Flow:

```bash
curl -X POST localhost/start \
-H "Content-Type: application/json" \
-d '{"user":"test"}'
```

Expected:

```text
Service A
→ Service B
→ Service C
→ Service A callback
```

---

# Logging

Logs are available through systemd:

```bash
journalctl -u production-service-a
journalctl -u production-service-b
journalctl -u production-service-c
```

Logs contain:

* Timestamp
* Service Name
* Event
* Request ID
* Status

---

# Request Tracing

Each request receives a unique request ID.

The request ID is propagated through:

```text
Service A
→ Service B
→ Service C
→ Service A callback
```

This allows end-to-end tracing across all services.

---

# Troubleshooting Guide

## Service Startup Failure

Check:

```bash
systemctl status production-service-a
journalctl -u production-service-a -n 50
```

---

## Service Dependency Failure

Check dependent services:

```bash
systemctl status production-service-b
systemctl status production-service-c
```

---

## Reverse Proxy Failure

Check:

```bash
systemctl status nginx
sudo nginx -t
```

---

## Service Discovery Failure

Check:

```bash
getent hosts service-b.internal
getent hosts service-c.internal
```

---

## Network Access Failure

Check listening ports:

```bash
sudo ss -tulpn
```

---

## Missing Logs

Check:

```bash
journalctl -u production-service-a
```

---

## Invalid Routing

Check Nginx configuration:

```bash
sudo nginx -T
```

---

## Inter-Service Communication Failure

Verify:

```bash
curl localhost:3001/health
curl localhost:3002/health
curl localhost:3003/health
```

---

# Reboot Recovery Verification

Verify automatic startup after reboot:

```bash
sudo reboot
```

After reconnecting:

```bash
systemctl status production-service-a
systemctl status production-service-b
systemctl status production-service-c
systemctl status nginx
```

All services should automatically recover.

---

# Production Readiness Summary

Implemented:

* Three independent Node.js services
* Nginx reverse proxy
* Service discovery
* Structured JSON logging
* Request tracing
* Internal service protection
* systemd lifecycle management
* Automatic restart
* Reboot recovery
* Operational troubleshooting procedures

import http from 'k6/http'
import { sleep, check } from 'k6'

export const options = {
    vus: 5,
    duration: '30s'
}

export default function () {

    const response = http.get('https://example.com')

    check(response, {
        'status is 200': (r) => r.status === 200
    })

    sleep(1)
}


/**
 * 
  options
   ↓
controls the test

default()
   ↓
what every VU executes

http.get/post/put/delete
   ↓
API request

check()
   ↓
validation

sleep()
   ↓
pacing



p50 → typical
p90 → slower users
p95 → important SLA
p99 → worst-end experience
 */
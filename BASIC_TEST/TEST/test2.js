import http from 'k6/http'
import { sleep, check } from 'k6'
import { Trend } from "k6/metrics"
//Trend --> track response time 

const api_reponsetime = new Trend("pizza_response_time")
const api_requesttime = new Trend("pizza_request_time")

export const options = {
    stages: [
        { duration: "4s", target: 2 }, // Ramp up to 2 vus over 4 sec
        { duration: "5s", target: 5 }, // stay at 5vus sec 
        { duration: "3s", target: 0 },// ramp down to zero 
    ],

    thresholds: {
        "http_req_duration": ['p(95)<400'], // expect that time is less that 100 ms 
        "http_req_failed": ['rate<0.1'], //setting passing rate for determine failure 
        "checks": ['rate>0.9'], // more than 90% or check should pass,
        "http_req_duration{name:api}": ['p(95)<500'], // tagging to get the logs of each separtely 
        "http_req_failed{name:api}": ['rate<0.1'],
        "pizza_response_time": ['p(95)<200'],
        'pizza_request_time': ['p(95)<200']
    }

}


export default function () {

    const response = http.get('https://quickpizza.grafana.com/')
    api_reponsetime.add(response.timings.waiting)
    api_requesttime.add(response.timings.sending)
    check(response, {
        "verify status is 200": (response) => response.status === 200,
        "page contains pizza": (response) => response.body.includes('pizza')
    })


    http.get('https://quickpizza.grafana.com/api/pizza', { tags: { name: "api" } })

}
//  http_req_duration --> time taken for request + time taken for response
//  expected_response:true   --> only for passed requested 

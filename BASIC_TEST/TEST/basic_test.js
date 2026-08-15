import http from 'k6/http'
import sleep from 'k6'

export const options = {
    vus: 3,
    duration: "10s",
    thresholds: {
        "http_req_duration": ['p(95)<400'], // expect that time is less that 100 ms 
        "http_req_failed": ['rate<0.5'] //setting passing rate for determine failure 
    }

}


export default function () {
    http.get('https://quickpizza.grafana.com/')
    sleep(1)
}

//  http_req_duration --> time taken for request + time taken for response
//  expected_response:true   --> only for passed requested 

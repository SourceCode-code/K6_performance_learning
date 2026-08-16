import http from 'k6/http'
import { sleep, group, check } from 'k6'

const BaseURL = 'https://quickpizza.grafana.com'

// --------------------------------------------------
// RANDOM STRING GENERATOR
// --------------------------------------------------

function generateRandomString(length) {

    const characters =
        "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"

    let result = ""

    for (let i = 0; i < length; i++) {

        result += characters.charAt(
            Math.floor(Math.random() * characters.length)
        )

    }

    return result
}


// --------------------------------------------------
// K6 OPTIONS
// --------------------------------------------------

export const options = {

    stages: [
        { duration: "4s", target: 2 }, // Ramp up to 2 VUs
        { duration: "5s", target: 5 }, // Ramp up to 5 VUs
        { duration: "3s", target: 0 }  // Ramp down to 0 VUs
    ],

    thresholds: {

        // 95% of HTTP requests should complete below 400ms
        "http_req_duration": ['p(95)<400'],

        // Less than 10% of HTTP requests should fail
        "http_req_failed": ['rate<0.1'],

        // More than 90% of checks should pass
        "checks": ['rate>0.9'],

        // 95% of iterations should complete below 5 seconds
        "iteration_duration": ['p(95)<5000'],

        "group_duration{group:::User Registration}":['p(95)<550']
    }
}


// --------------------------------------------------
// MAIN TEST
// --------------------------------------------------

export default function () {

    let authToken = null
    let loginSuccessful = false
    let orderId = null


    // --------------------------------------------------
    // GENERATE UNIQUE USER CREDENTIALS
    // --------------------------------------------------

    const USERNAME =
        `Siddhantgadakh${generateRandomString(7)}1`

    const PASSWORD =
        `Securepass123${generateRandomString(5)}`


    // --------------------------------------------------
    // COMMON REQUEST PARAMS
    // --------------------------------------------------

    const params = {

        headers: {
            "Content-Type": "application/json"
        }

    }


    // ==================================================
    // 1. USER REGISTRATION
    // ==================================================

    group("User Registration", function () {

        const registerPayload = {

            username: USERNAME,
            password: PASSWORD

        }


        const registerResponse = http.post(

            `${BaseURL}/api/users`,

            JSON.stringify(registerPayload),

            params

        )


        const userRegistered = check(registerResponse, {

            "Verify registration status is 201":
                (r) => r.status === 201

        })


        if (userRegistered) {

            console.log(
                `User registered successfully: ${USERNAME}`
            )

        } else {

            console.error(
                `User registration failed: ${USERNAME} | Status: ${registerResponse.status} | Response: ${registerResponse.body}`
            )

        }


        sleep(1)

    })


    // ==================================================
    // 2. USER LOGIN
    // ==================================================

    group("User Login", function () {

        const loginPayload = {

            username: USERNAME,
            password: PASSWORD

        }


        const loginResponse = http.post(

            `${BaseURL}/api/users/token/login`,

            JSON.stringify(loginPayload),

            params

        )


        const userValidated = check(loginResponse, {

            "Verify login success":
                (r) => r.status === 200,

            "Verify token is present":
                (r) => r.json("token") !== undefined

        })


        if (userValidated) {

            authToken = loginResponse.json("token")

            loginSuccessful = true

            console.log(
                `User authenticated successfully: ${USERNAME}`
            )

        } else {

            loginSuccessful = false

            console.error(
                `User authentication failed: ${USERNAME} | Status: ${loginResponse.status} | Response: ${loginResponse.body}`
            )

        }

    })


    // ==================================================
    // 3. ORDER MANAGEMENT
    // ==================================================

    // Only continue if login was successful

    if (!loginSuccessful) {

        console.error(
            `Skipping Order Management because login failed for: ${USERNAME}`
        )

        return
    }


    group("Order Management", function () {
        // --------------------------------------------------
        // AUTHENTICATED REQUEST PARAMS
        // --------------------------------------------------
        const orderParams = {
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${authToken}`
            }

        }


        // --------------------------------------------------
        // ORDER / PIZZA PAYLOAD
        // --------------------------------------------------

        const orderPayload = {
            maxCaloriesPerSlice: 1000,
            mustBeVegetarian: true,
            excludedIngredients: [],
            excludedTools: [
                "Pizza cutter"
            ],
            maxNumberOfToppings: 9,
            minNumberOfToppings: 2,
            customName: "hello"
        }
        // --------------------------------------------------
        // CREATE ORDER
        // --------------------------------------------------
        const createOrderResponse = http.post(
            `${BaseURL}/api/pizza`,
            JSON.stringify(orderPayload),
            orderParams
        )
        // --------------------------------------------------
        // VALIDATE ORDER RESPONSE
        // --------------------------------------------------
        const orderCreated = check(createOrderResponse, {
            "Verify order creation status":
                (r) => r.status === 200,
            "Verify order id is present":
                (r) => r.json("pizza.id") !== undefined,
            "Verify pizza name is present":
                (r) =>
                    r.json("pizza.name") === orderPayload.customName
        })
        // --------------------------------------------------
        // ORDER RESULT
        // --------------------------------------------------
        if (orderCreated) {
            orderId =
                createOrderResponse.json("pizza.id")
            console.log(`Order successfully created: ${orderId}`)
        } else {
            console.error(`Order creation failed | Status: ${createOrderResponse.status} | Response: ${createOrderResponse.body}`)
        }
        sleep(0.5)
    })

    // ==================================================
    // 3. ORDER recived 
    // ==================================================
    group("retrive Order", function () {
        const orderParams = {
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${authToken}`
            }


        }

        const orderPayload = {
            maxCaloriesPerSlice: 1000,
            mustBeVegetarian: true,
            excludedIngredients: [],
            excludedTools: [
                "Pizza cutter"
            ],
            maxNumberOfToppings: 9,
            minNumberOfToppings: 2,
            customName: "hello"
        }
        const getOrderResponse = http.get(
            `${BaseURL}/api/pizza/${orderId}`,
            orderParams
        )

        const orderRertived = check(getOrderResponse, {
            "Verify order creation status":
                (r) => r.status === 200,
            "Verify order id is present":
                (r) => r.json("id") === orderId,
            "Verify pizza name is present":
                (r) =>
                    r.json("name") === orderPayload.customName
        })

        if (orderRertived) {
            console.log(`orderid retived successfully ${orderId}`)
        }
    })
}
import http from 'k6/http'
import { sleep, group, check } from 'k6'

const BaseURL = 'https://quickpizza.grafana.com'

function generateRandomString(length) {
    const characters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"
    let result = ""

    for (let i = 0; i < length; i++) {
        result += characters.charAt(
            Math.floor(Math.random() * characters.length)
        )
    }

    return result
}

export const options = {
    vus: 1,
    duration: "3s"
}

export default function () {

    // Generate credentials ONCE
    const USERNAME = `Siddhantgadakh${generateRandomString(7)}1`
    const PASSWORD = `Securepass123${generateRandomString(5)}`

    const params = {
        headers: {
            "Content-Type": "application/json"
        }
    }

    // ---------------- USER REGISTRATION ----------------

    group("User Registration", function () {

        const registerPayload = {
            username: USERNAME,
            password: PASSWORD
        }

        const response = http.post(
            `${BaseURL}/api/users`,
            JSON.stringify(registerPayload),
            params
        )

        const userRegistered = check(response, {
            "Verify registration status is 201": (r) => r.status === 201
        })

        if (userRegistered) {
            console.log(`User registered successfully: ${USERNAME}`)
        } else {
            console.log(
                `User registration failed: ${response.status} - ${response.body}`
            )
        }

        sleep(1)
    })


    // ---------------- USER LOGIN ----------------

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
            "Verify login success": (r) => r.status === 200,
            "Verify token is present": (r) => r.json("token") !== undefined
        })

        if (userValidated) {
            const authToken = loginResponse.json("token")

            console.log(
                `User authenticated successfully: ${USERNAME}`
            )

            console.log(`Token: ${authToken}`)
        } else {
            console.log(
                `User authentication failed: ${USERNAME} - ${loginResponse.status}`
            )
        }
    })
}
const axios = require('axios');

const BASE_URL = "http://localhost:5000/api";

const testConcurrency = async () => {
    try{
        const loginResponse = await axios.post(`${BASE_URL}/auth/signin`,{
            email: 'alex@example.com',
            password: 'Seed@123',
        });

        const token = loginResponse.data.token;
        console.log("login successfull");

        const projectsResponse = await axios.get(`${BASE_URL}/projects`,{
            headers: {
                Authorization: `Bearer ${token}`,
            },
        });

        const projects = projectsResponse.data.projects;

        const payProject = projects.find((project) => project.project_key === 'PAY');

        if (!payProject){
            throw new Error("PAY project not found");
        }

        const projectId = payProject.id;
        console.log(`PAY project ID: ${projectId}`);

        const requests = Array.from({length: 50},(_, index) => axios.post(`${BASE_URL}/tickets`,{
            project_id: projectId,
            title: `Concurrency Test Ticket ${index + 1}`,
            description: "Created during the 50-request concurrenct test.",
            type:'Task',
            priority: 'Medium'
        },
        {
            headers: {
                Authorization: `Bearer ${token}`,
            },
        }
        ));

        const results = await Promise.allSettled(requests);

        const successful = results.filter((result) => result.status === "fulfilled");
        const failed = results.filter((result) => result.status === "rejected");

        const ticketNumbers = successful.map((result)  => result.value.data.ticket.ticket_number);
        const uniqueTicketNumbers = new Set(ticketNumbers);
        console.log("\n---Concurrency Test Result---");
        console.log(`Total requests: ${results.length}`);
        console.log(`Successful requests: ${successful.length}`);
        console.log(`Failed requests: ${failed.length}`);
        console.log(`Unique ticket numbers: ${uniqueTicketNumbers.size}`);

        if (failed.length > 0){
            console.log("\nFailed requests:");
            failed.forEach((result) => {
                console.log(result.reason?.data || result.reason.message);
            });
        }

        if (successful.length === 50 && uniqueTicketNumbers.size === 50){
            console.log("\nPASS: ALL 50 tickets were created with unique numbers");
        }else{
            console.log("\nFAIL: The concurrency test did not meet expectations.")
        }
    } catch (error){
        console.error("concurrency test error:",error.response?.data || error.message);
    }
}

testConcurrency();
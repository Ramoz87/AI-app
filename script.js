// Weather Forecast AI based app
// GIVEN an API application that accepts user input via POST routes
// WHEN the application is prompted for information or a question
// THEN an AI generated response is produced and sent back in JSON format

const { ChatOpenAI } = require("@langchain/openai");
const { PromptTemplate } = require("@langchain/core/prompts");
const { StructuredOutputParser } = require("langchain/output_parsers");

require('dotenv').config();

const express = require('express');
const app = express();
const port = 3000;

app.use(express.json());

const model = new ChatOpenAI({
    openAIApiKey: process.env.OPENAI_API_KEY,
    temperature: 0,
    model: "gpt-3.5-turbo"
});

const parser = StructuredOutputParser.fromNamesAndDescriptions({
    location: "Location from user's question",
    source: "Source of the weather forecast data",
    forecast: [{
        date: "Date in format YYYY-MM-DD from the answer",
        details: "Weather forecast for user location"
    }]
});

const formatInstructions = parser.getFormatInstructions();

const template = new PromptTemplate({
    template: "You are a whather forecast expert. Provide wheather forecast for user location and all remaining days of the current week. If user doesn't provide the location, ask him to provide location in his question. If user specified the date, then only provide wheather forecast for this date.\n{format_instructions}\n{question}",
    inputVariables: ["question"],
    partialVariables: { format_instructions: formatInstructions }
});

const prompt = async (input) => {
    const promptInput = await template.format({
        question: input
    });

    const output = await model.invoke(promptInput);

    try {
        const result = await parser.parse(output);
        return result;
    } catch (e) {
        return output;
    }
};

// POST route to accept a question and respond
app.post('/ask', async (req, res) => {
    try {
        const { question } = req.body;
        if (!question) {
            return res.status(400).json({ error: 'Please, ask your question.' });
        }
        const result = await prompt(question);
        res.json({ result });
    } catch (err) {
        res.status(500).json({
            error: 'Internal server error.',
            details: err.message
        });
    }
});

app.listen(port, () => {
    console.log(`API app listening at http://localhost:${port}`);
});

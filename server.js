//OpenAI has its own library, so it's important to point out that this version of OpenAI comes directly from langchain.
const { ChatOpenAI } = require("@langchain/openai");
const { PromptTemplate } = require("@langchain/core/prompts");
const { StructuredOutputParser } = require("langchain/output_parsers");

require('dotenv').config();

const express = require('express');
const bodyParser = require('body-parser');
const app = express();
const port = 3000;

// Middleware to parse JSON requests
app.use(bodyParser.json());

const model = new ChatOpenAI({ 
	openAIApiKey: process.env.OPENAI_API_KEY,
	temperature: 0,
	model: 'gpt-3.5-turbo'
});

// With a `StructuredOutputParser` we can define a schema for the output.
const parser = StructuredOutputParser.fromNamesAndDescriptions({
	code: "JavaScript code that answers the user's question",
	explanation: "detailed explanation of the example code provided"
});

const formatInstructions = parser.getFormatInstructions();

const prompt = new PromptTemplate({
	template: "You are a programming expert and will answer the user’s coding questions as thoroughly as possible using JavaScript. If the question is unrelated to coding, do not answer.\n{format_instructions}\n{question}",
  	inputVariables: ["question"],
	partialVariables: { format_instructions: formatInstructions }
});

const promptFunc = async (input) => {
  try {
	const promptInput = await prompt.format({
		question: input
	});
    
	const res = await model.invoke(promptInput);
	
// For a non-coding question, the model returns an error message, causing parse() to throw an exception.
// In this case, simply return the error message instead of the parsed results.
	try { 
      	  const parsedResult = await parser.parse(res);
      	  return parsedResult;
    	} catch (e) { 
      	  return res;
    	}
  }
  catch (err) {
	console.error(err);
	throw(err);
  }
};

// Endpoint to handle request
app.post('/ask', async (req, res) => {
  try {
    const question = req.body.question;

    if (!question) {
      return res.status(400).json({ error: 'Please provide a question in the request body.' });
    }

    const result = await promptFunc(question);
    res.json({ result });
  } catch (error) {
    console.error('Error:', error.message);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Start the server
app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});
  
// Tests
//console.log(promptFunc("How do you capitalize all characters of a string in JavaScript?"));
//console.log(model);
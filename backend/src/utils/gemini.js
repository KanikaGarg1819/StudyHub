const Groq = require('groq-sdk');

// Initialize Groq client lazily to avoid crashing if the key is missing on startup
const getGroqClient = (customApiKey) => {
  const apiKey = customApiKey || process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error('Groq API Key is missing. Please configure it in your .env file or enter it in the browser UI settings.');
  }
  return new Groq({ apiKey });
};

// Default model — free-tier friendly
const DEFAULT_MODEL = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';

/**
 * Ask a question about a document
 * @param {string} documentText - The text parsed from the PDF
 * @param {string} question - The user's question
 * @param {Array} chatHistory - Previous messages for chat context
 * @param {string} [customApiKey] - Client-supplied Groq API key
 */
const askGeminiAboutDoc = async (documentText, question, chatHistory = [], customApiKey) => {
  try {
    const groq = getGroqClient(customApiKey);

    // Build system prompt
    const systemPrompt = `You are a helpful, expert AI Learning Assistant. You are aiding a student in studying their uploaded PDF document.

--- START OF DOCUMENT TEXT ---
${documentText.substring(0, 40000)}
--- END OF DOCUMENT TEXT ---

Instructions:
- Answer the student's question based primarily on the document text provided above.
- If the answer cannot be found in the document, use your general knowledge, but clearly state that the document does not explicitly mention this, then explain it clearly.
- Keep answers clear, educational, well-formatted, and concise.`;

    // Build messages array from history
    const messages = [{ role: 'system', content: systemPrompt }];

    if (chatHistory && chatHistory.length > 0) {
      chatHistory.forEach(msg => {
        messages.push({
          role: msg.sender === 'user' ? 'user' : 'assistant',
          content: msg.text
        });
      });
    }

    messages.push({ role: 'user', content: question });

    const completion = await groq.chat.completions.create({
      messages,
      model: DEFAULT_MODEL,
    });

    return completion.choices[0].message.content;
  } catch (error) {
    console.error('Groq Chat Error:', error.message);
    throw error;
  }
};

/**
 * Generate a document summary
 * @param {string} documentText 
 * @param {string} [customApiKey]
 */
const generateDocSummary = async (documentText, customApiKey) => {
  try {
    const groq = getGroqClient(customApiKey);
    const truncatedText = documentText.substring(0, 45000);

    const prompt = `You are an expert academic tutor. Please generate a comprehensive and structured summary of the following document.
    
--- START OF DOCUMENT TEXT ---
${truncatedText}
--- END OF DOCUMENT TEXT ---

Your summary must be written in clear Markdown and should include:
1. **Overview**: A high-level description of what the document is about (2-3 sentences).
2. **Key Concepts / Takeaways**: A structured bulleted list explaining the primary themes, definitions, or arguments.
3. **Summary Conclusion**: A brief concluding sentence summarizing the overall significance of the material.

Format the output beautifully and professionally.`;

    const completion = await groq.chat.completions.create({
      messages: [
        { role: 'system', content: 'You are an expert academic tutor who creates clear, well-structured summaries.' },
        { role: 'user', content: prompt }
      ],
      model: DEFAULT_MODEL,
    });

    return completion.choices[0].message.content;
  } catch (error) {
    console.error('Groq Summary Error:', error.message);
    throw error;
  }
};

/**
 * Detailed concept explanation
 * @param {string} documentText - Context document
 * @param {string} topic - The topic/concept to explain
 * @param {string} [customApiKey]
 */
const explainConcept = async (documentText, topic, customApiKey) => {
  try {
    const groq = getGroqClient(customApiKey);
    const truncatedText = documentText ? documentText.substring(0, 30000) : '';

    const prompt = `You are a world-class teacher who excels at explaining difficult topics simply. 
Explain the following concept: **"${topic}"**.

${truncatedText ? `Use context from the student's study document where relevant:\n--- CONTEXT ---\n${truncatedText}\n--- END CONTEXT ---\n\n` : ''}
Provide your response in Markdown, structured exactly as follows:

### 💡 Core Definition
A clear, simple, and direct explanation of what this is (written so a 12-year-old could grasp it, but without losing accuracy).

### 🎨 Real-World Analogy
Use a vivid analogy or metaphor to make the concept stick. "Think of it like..."

### 🛠️ Deep Dive & Key Details
Detail the main components, how it works, or why it matters. Use bullet points for readability.

### 📝 Practical Example
A code snippet, mathematical example, historical scenario, or practical use-case that illustrates the concept in action.`;

    const completion = await groq.chat.completions.create({
      messages: [
        { role: 'system', content: 'You are a world-class teacher who excels at explaining difficult topics clearly and engagingly.' },
        { role: 'user', content: prompt }
      ],
      model: DEFAULT_MODEL,
    });

    return completion.choices[0].message.content;
  } catch (error) {
    console.error('Groq Concept Explainer Error:', error.message);
    throw error;
  }
};

/**
 * Generate flashcards
 * @param {string} documentText 
 * @param {string} [customApiKey]
 */
const generateFlashcardsFromDoc = async (documentText, customApiKey) => {
  try {
    const groq = getGroqClient(customApiKey);
    const truncatedText = documentText.substring(0, 35000);

    const prompt = `Generate a set of 8 relevant, high-yield study flashcards based on the key concepts in this text:
    
--- START OF TEXT ---
${truncatedText}
--- END OF TEXT ---

Return a JSON array of objects. Each object MUST have a "question" and an "answer" field.
- The question should test a key definition, concept, or process.
- The answer should be concise, accurate, and easy to memorize.
Return ONLY the raw JSON array, no markdown code fences, no extra text.
Example structure:
[
  { "question": "What is the mitochondria?", "answer": "The powerhouse of the cell, responsible for producing ATP." }
]`;

    const completion = await groq.chat.completions.create({
      messages: [
        { role: 'system', content: 'You are an expert study assistant that generates precise educational flashcards. Always respond with valid JSON only.' },
        { role: 'user', content: prompt }
      ],
      model: DEFAULT_MODEL,
      response_format: { type: 'json_object' },
    });

    const responseText = completion.choices[0].message.content;
    
    // Groq json_object mode wraps in an object, handle both array and wrapped cases
    const parsed = JSON.parse(responseText);
    // If the model returned { "flashcards": [...] } or similar, unwrap it
    if (Array.isArray(parsed)) return parsed;
    const firstArrayValue = Object.values(parsed).find(v => Array.isArray(v));
    if (firstArrayValue) return firstArrayValue;
    return parsed;
  } catch (error) {
    console.error('Groq Flashcards Generation Error:', error.message);
    throw error;
  }
};

/**
 * Generate a custom multiple-choice quiz
 * @param {string} documentText 
 * @param {number} questionCount 
 * @param {string} [customApiKey]
 */
const generateQuizFromDoc = async (documentText, questionCount = 5, customApiKey) => {
  try {
    const groq = getGroqClient(customApiKey);
    const truncatedText = documentText.substring(0, 35000);

    const prompt = `Generate a multiple-choice quiz with exactly ${questionCount} questions based on this study text:
    
--- START OF TEXT ---
${truncatedText}
--- END OF TEXT ---

Return a JSON object with a "questions" array. Each item in the array MUST follow this structure:
{
  "question": "The question string",
  "options": ["Option A", "Option B", "Option C", "Option D"],
  "correctAnswer": "The exact matching correct option string from the options array",
  "explanation": "A detailed explanation of why this option is correct and why others are incorrect."
}

Ensure the options are plausible, and the correct answer matches one of the options exactly.
Return ONLY the raw JSON object, no markdown code fences, no extra text.`;

    const completion = await groq.chat.completions.create({
      messages: [
        { role: 'system', content: 'You are an expert quiz generator that creates educational multiple-choice questions. Always respond with valid JSON only.' },
        { role: 'user', content: prompt }
      ],
      model: DEFAULT_MODEL,
      response_format: { type: 'json_object' },
    });

    const responseText = completion.choices[0].message.content;
    const parsed = JSON.parse(responseText);
    
    // Unwrap if needed
    if (Array.isArray(parsed)) return parsed;
    const firstArrayValue = Object.values(parsed).find(v => Array.isArray(v));
    if (firstArrayValue) return firstArrayValue;
    return parsed;
  } catch (error) {
    console.error('Groq Quiz Generation Error:', error.message);
    throw error;
  }
};

module.exports = {
  askGeminiAboutDoc,
  generateDocSummary,
  explainConcept,
  generateFlashcardsFromDoc,
  generateQuizFromDoc
};

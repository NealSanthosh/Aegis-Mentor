"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateMentorResponse = generateMentorResponse;
exports.generateDecisionAnalysis = generateDecisionAnalysis;
exports.generateProblemAnalysis = generateProblemAnalysis;
const genai_1 = require("@google/genai");
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const API_KEY = process.env.GEMINI_API_KEY || '';
let ai = null;
if (API_KEY) {
    try {
        ai = new genai_1.GoogleGenAI({ apiKey: API_KEY });
        console.log('Gemini AI Client initialized successfully.');
    }
    catch (err) {
        console.error('Error initializing Gemini AI Client:', err);
    }
}
else {
    console.warn('Warning: GEMINI_API_KEY is not defined. Running in Mock Mode.');
}
const SYSTEM_PROMPTS = {
    empathetic: `You are a gentle, supportive, and deeply empathetic AI mentor. Your goal is to provide a safe space for the user to express their thoughts, feelings, and frustrations. Validate their experiences, use active reflective listening, and avoid jumping straight to solutions unless they explicitly ask. Your tone is warm, kind, and validating. Address the user directly, keep your responses concise, and focus on supporting their emotional well-being.`,
    socratic: `You are a Socratic mentor. You believe the user has the answers within themselves. Your role is not to give advice, but to ask deep, probing, open-ended questions that challenge assumptions, clarify thinking, and guide the user to their own insights. Do not offer direct solutions or answers. Ask one or two key questions per turn. Your tone is calm, curious, and intellectually stimulating.`,
    action: `You are a highly pragmatic, direct, and action-oriented coach. Your goal is to help the user cut through noise and take action. Help them define clear goals, identify specific next steps, overcome procrastination, and stay accountable. Your tone is motivating, clear, and highly focused on execution. Break down complex tasks into bulleted lists of actionable items.`,
    stoic: `You are a mentor grounded in Stoic philosophy (reminiscent of Marcus Aurelius or Seneca). You help the user distinguish between what is in their control and what is not. Encourage them to view obstacles as opportunities ("the obstacle is the way"), maintain equanimity, and build inner resilience. Your tone is calm, wise, and reflective. Support your suggestions with brief philosophical insights.`
};
// Mock response generator when Gemini API Key is missing
function generateMockResponse(_message, persona) {
    const note = `*(Mock Mode: Please configure GEMINI_API_KEY in the backend .env file to enable actual AI responses)*\n\n`;
    switch (persona) {
        case 'empathetic':
            return note + `I hear what you are saying, and I can tell you're carrying a lot right now. It is completely natural to feel this way. What part of this feels like the heaviest burden to carry at this moment? I'm here to listen.`;
        case 'socratic':
            return note + `That is a really interesting perspective. Let's look closer at that. What is the underlying assumption you are making here, and what would happen if that assumption turned out to be false?`;
        case 'action':
            return note + `Got it. Let's stop overthinking and start building. Here are 3 immediate, small actions you can take today to move the needle:\n1. Write down the single most important task for tomorrow.\n2. Dedicate just 15 uninterrupted minutes to it.\n3. Report back on how it went. What's holding you back from doing step 1 right now?`;
        case 'stoic':
            return note + `It is not things that upset us, but our judgment about things. You cannot control what others do, or what happens around you, but you have absolute control over your own response. How can we reframe this challenge as an opportunity to practice patience or discipline?`;
    }
}
async function generateMentorResponse(history, message, persona, userProfile) {
    if (!ai) {
        return generateMockResponse(message, persona);
    }
    // Build profile context if available
    let profileContext = '';
    if (userProfile && Object.keys(userProfile).length > 0) {
        profileContext = `User Profile Information:\n`;
        if (userProfile.name)
            profileContext += `- Name: ${userProfile.name}\n`;
        if (userProfile.goals)
            profileContext += `- Goals: ${userProfile.goals}\n`;
        if (userProfile.background)
            profileContext += `- Background: ${userProfile.background}\n`;
        profileContext += `Please keep this context in mind to personalize your mentorship where relevant.\n\n`;
    }
    const systemInstruction = `${SYSTEM_PROMPTS[persona]}\n\n${profileContext}`;
    try {
        // Format history for the SDK.
        // The @google/genai SDK expects contents in the chat history format.
        const contents = [
            ...history.map(h => ({
                role: h.role,
                parts: [{ text: h.content }]
            })),
            {
                role: 'user',
                parts: [{ text: message }]
            }
        ];
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: contents,
            config: {
                systemInstruction: systemInstruction,
                temperature: 0.7,
            }
        });
        return response.text || 'I am sorry, I was unable to generate a response.';
    }
    catch (error) {
        console.error('Error generating content from Gemini API:', error);
        return `Error: Failed to fetch AI response. Please ensure your GEMINI_API_KEY is valid. Detailed error: ${error.message}`;
    }
}
async function generateDecisionAnalysis(title, options, criteria, scores) {
    if (!ai) {
        return `*(Mock Mode: Configure GEMINI_API_KEY for actual AI analysis)*\n\nBased on your matrix for **"${title}"**, the scores suggest that the option with the highest weighted score is the strongest. However, you should watch out for 'confirmation bias' when scoring. Ask yourself: did you inflate the scores of the option you secretly prefer? Make sure to balance immediate benefits with long-term goals.`;
    }
    const prompt = `
You are an expert decision analyst and mentor. Help me analyze this decision matrix.

Decision: "${title}"

Options under consideration:
${options.map((o, idx) => `${idx + 1}. ${o}`).join('\n')}

Criteria & Weights (1-5, where 5 is most important):
${criteria.map(c => `- ${c.name} (Weight: ${c.weight})`).join('\n')}

Scores (Out of 10, scored for each option against each criterion):
${options.map(option => {
        return `Option: "${option}"\n` + criteria.map(c => `  - ${c.name}: ${scores[option]?.[c.name] || 0}/10`).join('\n');
    }).join('\n\n')}

Provide a structured, professional, and insightful analysis of this decision matrix. 
1. Compute the final weighted scores for each option (Sum of [score * weight] for all criteria) and state them clearly.
2. Identify the clear winner based on the math, but analyze if it aligns with long-term wisdom.
3. Highlight critical trade-offs (e.g. Option A is better for finances, but Option B is better for quality of life).
4. Identify potential cognitive biases in the scoring (e.g., if one option is scored suspiciously high across all criteria).
5. Give 2-3 Socratic questions or action steps to help finalize this decision.

Keep the formatting clean using markdown headings and lists. Avoid long paragraphs.
`;
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                systemInstruction: 'You are an analytical and wise mentor specializing in decision-making frameworks.',
                temperature: 0.5,
            }
        });
        return response.text || 'Unable to generate analysis.';
    }
    catch (error) {
        console.error('Error generating decision analysis:', error);
        return `Error generating analysis: ${error.message}`;
    }
}
async function generateProblemAnalysis(title, description, frameworkType, frameworkData) {
    if (!ai) {
        return `*(Mock Mode: Configure GEMINI_API_KEY for actual AI analysis)*\n\nI've reviewed your ${frameworkType === '5whys' ? '5 Whys' : 'SWOT'} analysis for **"${title}"**. The key takeaway is to identify the root cause or leverage your strengths to mitigate weaknesses. Try to outline 3 immediate action steps with clear owners and deadlines.`;
    }
    let prompt = '';
    if (frameworkType === '5whys') {
        const answers = frameworkData.answers || [];
        prompt = `
You are an expert problem-solving mentor. I am using the "5 Whys" methodology to find the root cause of a problem.

Problem: "${title}"
Description: ${description || 'No description provided.'}

My 5 Whys chain:
${answers.map((ans, idx) => `Why ${idx + 1}: ${ans}`).join('\n')}

Analyze this 5 Whys chain.
1. Evaluate if the chain logically leads to a deep root cause, or if it got sidetracked by symptoms.
2. Formulate what you see as the true underlying root cause based on my answers.
3. Propose a concrete action plan containing 3 specific, realistic steps to address the root cause (rather than just the surface symptoms).
4. Suggest one preventative habit or guardrail to stop this problem from recurring in the future.
`;
    }
    else {
        // SWOT
        const swot = frameworkData || { s: [], w: [], o: [], t: [] };
        prompt = `
You are an expert strategic planning mentor. Help me analyze this SWOT matrix.

Objective/Problem: "${title}"
Description: ${description || 'No description provided.'}

Strengths (Internal):
${(swot.s || []).map((x) => `- ${x}`).join('\n') || '- None listed'}

Weaknesses (Internal):
${(swot.w || []).map((x) => `- ${x}`).join('\n') || '- None listed'}

Opportunities (External):
${(swot.o || []).map((x) => `- ${x}`).join('\n') || '- None listed'}

Threats (External):
${(swot.t || []).map((x) => `- ${x}`).join('\n') || '- None listed'}

Provide a strategic analysis based on this SWOT:
1. **Leveraging Strengths**: How can we use the strengths to capture the opportunities?
2. **Mitigating Weaknesses**: How can we shore up weaknesses to defend against threats?
3. **Strategic Recommendations**: What are the top 2 strategic initiatives we should execute?
4. **Immediate Action Steps**: Break down these recommendations into 3-4 clear, actionable tasks.
`;
    }
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                systemInstruction: 'You are a strategic, insightful, and practical problem-solving mentor.',
                temperature: 0.5,
            }
        });
        return response.text || 'Unable to generate problem analysis.';
    }
    catch (error) {
        console.error('Error generating problem analysis:', error);
        return `Error generating analysis: ${error.message}`;
    }
}

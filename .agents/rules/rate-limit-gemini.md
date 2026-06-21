When you hit "Rate Limit Exceeded" with Gemini:

1. **Immediate Fix:**
   - Wait 60 seconds before retrying
   - Check your quota at Google AI Studio

2. **Optimize Prompts:**
   - Reduce context size by summarizing previous messages
   - Use more specific, focused prompts
   - Avoid sending large code files unnecessarily

3. **Best Practices:**
   - Implement exponential backoff
   - Cache responses when possible
   - Use streaming responses for better UX
   - Consider upgrading to Gemini Advanced for higher limits

4. **Code Example:**
   ```javascript
   async function retryWithBackoff(fn, maxRetries = 3) {
     for (let i = 0; i < maxRetries; i++) {
       try {
         return await fn();
       } catch (error) {
         if (error.message.includes('Rate Limit')) {
           await new Promise(r => setTimeout(r, 1000 * Math.pow(2, i)));
         } else throw error;
       }
     }
   }
   ```

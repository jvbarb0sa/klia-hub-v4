const fs = require('fs');
const code = fs.readFileSync('src/pages/internal/InternalSocialHub.tsx', 'utf8');

let line = 1;
let stack = [];

for (let i = 0; i < code.length; i++) {
  if (code[i] === '\n') {
    line++;
  }

  if (code.slice(i, i + 4) === '<div' && !code.slice(i, i+10).match(/<divider/i)) { 
    // Wait, let's ignore anything in comments? 
    // This is a simple parser, let's assume no comments have divs
    let j = i;
    while(j < code.length && code[j] !== '>') j++;
    if (code[j-1] !== '/') {
      stack.push({tag: 'div', line: line});
    }
  } else if (code.slice(i, i + 6) === '</div') {
    let last = stack[stack.length - 1];
    if (last && last.tag === 'div') {
      stack.pop();
    } else {
      console.log('Unmatched </div at line ' + line);
    }
  } else if (code.slice(i, i + 14) === '<DialogContent') {
    stack.push({tag: 'DialogContent', line: line});
  } else if (code.slice(i, i + 15) === '</DialogContent') {
    let last = stack.pop();
    if(last && last.tag !== 'DialogContent') {
      console.log('Unmatched </DialogContent at line ' + line + '. Last open was ' + last.tag + ' at line ' + last.line);
    }
  }
}

console.log('Remaining open tags:', stack);

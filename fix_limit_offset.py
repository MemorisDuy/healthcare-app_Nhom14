#!/usr/bin/env python3
import re
import os

# Files to fix
files_to_fix = [
    'models/prediction.js',
    'models/appointment.js',
    'models/disease.js',
    'models/message.js',
    'models/user.js',
    'models/patient.js',
    'models/post.js',
    'models/comment.js'
]

def fix_limit_offset(file_path):
    """Fix LIMIT/OFFSET parameters by embedding them in query string instead of parameters"""
    
    with open(file_path, 'r', encoding='utf-8') as f:
        content = f.read()
    
    original_content = content
    
    # Find all LIMIT ? OFFSET ? patterns with their corresponding parameter arrays
    # Pattern 1: LIMIT ? OFFSET ?, [...params, parseInt(...), parseInt(...)]
    pattern1 = r'(LIMIT \? OFFSET \?[`\'"],\s*\[)(.*?)(parseInt\(safe(?:Limit|Offset)\)|parseInt\((?:limit|offset)\)|parseInt\([^)]*\))\s*,\s*(parseInt\(safe(?:Limit|Offset)\)|parseInt\((?:limit|offset)\)|parseInt\([^)]*\))\s*\]'
    
    def replace_limit_offset(match):
        prefix = match.group(1)
        params_before = match.group(2)
        first_param = match.group(3)
        second_param = match.group(4)
        
        # Extract the variable names without parseInt
        limit_match = re.search(r'safe[Ll]imit|limit', first_param)
        offset_match = re.search(r'safe[Oo]ffset|offset', second_param)
        
        # Clean up variable names
        limit_var = first_param.replace('parseInt(', '').replace(')', '').strip()
        offset_var = second_param.replace('parseInt(', '').replace(')', '').strip()
        
        # Return with embedded values
        return f'{prefix}{params_before}LIMIT ${{limit_var}} OFFSET ${{offset_var}}]'
    
    # More comprehensive approach - manually handle each file
    print(f"Processing {file_path}...")
    
    # Replace LIMIT ? OFFSET ? with hardcoded values
    # But we need to be smart about which variable to use
    
    # Pattern for getChatLogsByUser-like functions
    # LIMIT ? OFFSET ? followed by parameters array
    lines = content.split('\n')
    new_lines = []
    i = 0
    
    while i < len(lines):
        line = lines[i]
        
        # Check if this line has LIMIT ? OFFSET ?
        if 'LIMIT ? OFFSET ?' in line:
            # Look ahead to find the parameters array
            j = i + 1
            param_line = ''
            bracket_count = line.count('[') - line.count(']')
            
            # Collect the full SQL query and parameters
            while j < len(lines) and bracket_count > 0:
                param_line += lines[j]
                bracket_count += lines[j].count('[') - lines[j].count(']')
                j += 1
            
            # Extract safeLimit and safeOffset values
            limit_match = re.search(r'safeLimit|parseInt\(limit\)', param_line + lines[i])
            offset_match = re.search(r'safeOffset|parseInt\(offset\)', param_line + lines[i])
            
            if 'safeLimit' in param_line and 'safeOffset' in param_line:
                # Replace LIMIT ? OFFSET ? with ${safeLimit} ${safeOffset}
                new_line = line.replace('LIMIT ? OFFSET ?', 'LIMIT ${safeLimit} OFFSET ${safeOffset}')
                
                # Remove safeLimit and safeOffset from parameters if they're last two items
                new_lines.append(new_line)
                
                # Process parameter lines
                for k in range(i+1, j):
                    if k == j-1:  # Last parameter line
                        param_text = lines[k]
                        # Remove trailing parseInt(safeLimit) and parseInt(safeOffset)
                        param_text = re.sub(r',\s*parseInt\(safeLimit\)\s*,\s*parseInt\(safeOffset\)\s*', '', param_text)
                        param_text = re.sub(r',\s*safeLimit\s*,\s*safeOffset\s*', '', param_text)
                        new_lines.append(param_text)
                    else:
                        new_lines.append(lines[k])
                
                i = j
            else:
                new_lines.append(line)
                i += 1
        else:
            new_lines.append(line)
            i += 1
    
    new_content = '\n'.join(new_lines)
    
    if new_content != original_content:
        with open(file_path, 'w', encoding='utf-8') as f:
            f.write(new_content)
        print(f"✅ Fixed {file_path}")
    else:
        print(f"⚠️  No changes in {file_path}")

# Actually, let's use a simpler approach with regex replacements
def simple_fix(file_path):
    """Simple regex-based fix for LIMIT/OFFSET parameters"""
    
    with open(file_path, 'r', encoding='utf-8') as f:
        content = f.read()
    
    original = content
    
    # Pattern: LIMIT ? OFFSET ?\`, followed by array with parseInt(safeLimit), parseInt(safeOffset)
    # Replace with: LIMIT ${safeLimit} OFFSET ${safeOffset}` and remove from parameters
    
    # This is very specific - we need to handle actual code patterns
    # Let me read and analyze each file manually
    
    print(f"File: {file_path}")
    
    # Find all occurrences of LIMIT ? OFFSET ?
    matches = list(re.finditer(r'LIMIT \? OFFSET \?', content))
    print(f"  Found {len(matches)} occurrences of 'LIMIT ? OFFSET ?'")
    
    for match in matches:
        # Get context around the match
        start = max(0, match.start() - 100)
        end = min(len(content), match.end() + 100)
        context = content[start:end]
        print(f"  Context: ...{context}...")

# First, let's just analyze
for file in files_to_fix:
    if os.path.exists(file):
        simple_fix(file)
    else:
        print(f"File not found: {file}")

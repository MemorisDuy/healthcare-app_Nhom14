#!/usr/bin/env python3
import re
import os

def fix_limit_offset(content):
    """Fix LIMIT ? OFFSET ? parameters to ensure they are integers"""
    
    # Pattern 1: Find functions with db.execute containing LIMIT ? OFFSET ?
    # and ensure limit and offset are parseInt'd
    
    # Replace pattern: [variable, limit_var, offset_var]
    # With: [variable, parseInt(limit_var), parseInt(offset_var)]
    
    lines = content.split('\n')
    result = []
    i = 0
    while i < len(lines):
        line = lines[i]
        
        # Check if this line has a pattern like [something, limit, offset]
        # before a LIMIT ? OFFSET ? query
        if 'LIMIT ? OFFSET ?' in line or (i + 1 < len(lines) and 'LIMIT ? OFFSET ?' in lines[i + 1]):
            # Look ahead to find the parameters array
            params_match = re.search(r'\[\s*([^,]+)\s*,\s*([^,]+)\s*,\s*([^\]]+)\s*\]', line)
            if params_match and i + 2 < len(lines) and 'LIMIT' in lines[i + 2]:
                var1, var2, var3 = params_match.groups()
                var1, var2, var3 = var1.strip(), var2.strip(), var3.strip()
                
                # Check if var2 and var3 are already parseInt'd
                if not var2.startswith('parseInt(') and not var2.startswith('parseInt('):
                    # Replace with parseInt version
                    new_line = line.replace(
                        f'[{var1}, {var2}, {var3}]',
                        f'[{var1}, parseInt({var2}), parseInt({var3})]'
                    )
                    result.append(new_line)
                else:
                    result.append(line)
            else:
                result.append(line)
        else:
            result.append(line)
        i += 1
    
    return '\n'.join(result)

def process_file(filepath):
    """Process a single file"""
    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            content = f.read()
        
        # Look for specific patterns and fix them
        original_content = content
        
        # Pattern 1: [userId, limit, offset] -> [userId, parseInt(limit), parseInt(offset)]
        content = re.sub(
            r'\[\s*userId\s*,\s*limit\s*,\s*offset\s*\]',
            '[userId, parseInt(limit), parseInt(offset)]',
            content
        )
        
        # Pattern 2: [doctorId, limit, offset] -> [doctorId, parseInt(limit), parseInt(offset)]
        content = re.sub(
            r'\[\s*doctorId\s*,\s*limit\s*,\s*offset\s*\]',
            '[doctorId, parseInt(limit), parseInt(offset)]',
            content
        )
        
        # Pattern 3: [patientId, limit, offset] -> [patientId, parseInt(limit), parseInt(offset)]
        content = re.sub(
            r'\[\s*patientId\s*,\s*limit\s*,\s*offset\s*\]',
            '[patientId, parseInt(limit), parseInt(offset)]',
            content
        )
        
        # Pattern 4: [userId, limit, offset] for messages/comments
        # Already covered above
        
        # Pattern 5: Other patterns with limit and offset
        content = re.sub(
            r'\[\s*(\w+)\s*,\s*limit\s*,\s*offset\s*\]',
            r'[\1, parseInt(limit), parseInt(offset)]',
            content
        )
        
        if content != original_content:
            with open(filepath, 'w', encoding='utf-8') as f:
                f.write(content)
            print(f"✅ Fixed: {filepath}")
            return True
        else:
            print(f"⚠️  No changes needed: {filepath}")
            return False
    except Exception as e:
        print(f"❌ Error processing {filepath}: {e}")
        return False

# Process all model files
models_dir = 'g:\\DoAnThucTe\\healthcare-app\\models'
files_to_fix = [
    'appointment.js',
    'chatLog.js', 
    'comment.js',
    'disease.js',
    'message.js',
    'post.js',
    'user.js',
    'patient.js'
]

print("🔧 Fixing LIMIT/OFFSET parameters...\n")
for filename in files_to_fix:
    filepath = os.path.join(models_dir, filename)
    if os.path.exists(filepath):
        process_file(filepath)
    else:
        print(f"⚠️  File not found: {filepath}")

print("\n✨ Done!")

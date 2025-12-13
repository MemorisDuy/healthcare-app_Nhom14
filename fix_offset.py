#!/usr/bin/env python3
import re
import os

files_to_fix = {
    'models/prediction.js': [154, 207],
    'models/appointment.js': [188, 241, 295],
    'models/chatLog.js': [205],
    'models/disease.js': [173],
    'models/message.js': [54, 80],
    'models/user.js': [262],
    'models/patient.js': [180],
    'models/post.js': [90, 114],
    'models/comment.js': [50, 72],
    'models/doctor.js': [180]
}

workspace_root = 'g:\\DoAnThucTe\\healthcare-app'

for file_path, lines_to_fix in files_to_fix.items():
    full_path = os.path.join(workspace_root, file_path)
    
    if not os.path.exists(full_path):
        print(f"⚠️  File not found: {full_path}")
        continue
    
    try:
        with open(full_path, 'r', encoding='utf-8') as f:
            content = f.read()
        
        original_content = content
        lines = content.split('\n')
        
        for line_num in sorted(lines_to_fix, reverse=True):
            if line_num - 1 < len(lines):
                line = lines[line_num - 1]
                
                # Replace patterns like:
                # const safeOffset = (safePage - 1) * safeLimit;
                # const offset = (page - 1) * limit;
                
                if 'safeOffset' in line and '(safePage - 1) * safeLimit' in line:
                    lines[line_num - 1] = line.replace(
                        '(safePage - 1) * safeLimit',
                        'Math.floor((safePage - 1) * safeLimit)'
                    )
                elif 'offset' in line and '(page - 1) * limit' in line:
                    lines[line_num - 1] = line.replace(
                        '(page - 1) * limit',
                        'Math.floor((page - 1) * limit)'
                    )
        
        modified_content = '\n'.join(lines)
        
        if modified_content != original_content:
            with open(full_path, 'w', encoding='utf-8') as f:
                f.write(modified_content)
            print(f"✅ Fixed: {file_path}")
        else:
            print(f"⚠️  No changes: {file_path}")
    
    except Exception as e:
        print(f"❌ Error: {file_path} - {e}")

print("\n✨ Done!")

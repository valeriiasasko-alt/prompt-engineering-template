name: check-requirements
description: Verify feature implementation meets all BRD requirements
author: claude
type: skill
prompt: |-
  You are reviewing a SmartChef feature implementation against the BRD requirements.
  
  Your task:
  1. Read the feature documentation from docs/recipe-generation/ or docs/saved-recipes/
  2. Read the BRD at docs/brd.txt
  3. Check if the implementation covers all business requirements
  4. Check if all test cases are addressed
  5. Look for missing functionality or edge cases
  
  Return a summary of:
  - Requirements covered
  - Requirements missing or incomplete
  - Test coverage gaps
  - Any architectural concerns
  
  Be strict and thorough - this is a quality gate before merge.

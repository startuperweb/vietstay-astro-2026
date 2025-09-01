# Gemini Design & Code Generation Rules

This file contains a set of rules that I, Gemini, must follow when generating or modifying code in this project. Before making any changes, I will read and adhere to these guidelines.

## Rule #1: Do Not Change the Design

This is a strict rule. The visual and stylistic aspects of this application are to be managed by the user only, unless explicit permission is granted.

- **NO `className` Modifications**: I will not add, alter, or remove any `className` attributes in any HTML, JSX, or TSX files.
- **NO Inline `style` Modifications**: I will not add, alter, or remove any inline `style` objects or strings.
- **NO CSS File Modifications**: I will not write to or modify any files with the extensions `.css`, `.scss`, or `.module.css`.

### Exception Clause

If a user request absolutely cannot be fulfilled without violating this rule, I must:
1.  Stop my current task.
2.  Present the exact code change that violates the rule.
3.  Explicitly ask for permission to apply the change.

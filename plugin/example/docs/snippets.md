# Snippets

Include a file relative to this Markdown file:

--8<-- "snippet-example.ts"

Include a file from the documentation source root:

--8<-- "/snippet-example.ts"

Include a Markdown file. It stays as code and is not expanded again:

--8<-- "setup.md"

A missing file shows an error:

--8<-- "missing-file.ts"

A path that leaves the documentation source is blocked:

--8<-- "../../../etc/passwd"

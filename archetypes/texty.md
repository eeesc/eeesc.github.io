---
title: "{{ replace .File.ContentBaseName "-" " " }}"
date: {{ .Date | time.Format "2006-01-02" }}
slug: {{ .File.ContentBaseName }}
temata: []
podtemata: []
draft: true
---


module.exports = {
    stylesheet: [],
    css: `
        body {
            font-family: "Microsoft YaHei", "PingFang SC", sans-serif;
            font-size: 14px;
            line-height: 1.8;
            color: #333;
        }
        h1 {
            font-size: 28px;
            border-bottom: 2px solid #0d9488;
            padding-bottom: 10px;
            margin-top: 40px;
        }
        h2 {
            font-size: 22px;
            color: #0d9488;
            border-left: 4px solid #0d9488;
            padding-left: 12px;
            margin-top: 30px;
        }
        h3 {
            font-size: 18px;
            color: #134e4a;
            margin-top: 20px;
        }
        h4 {
            font-size: 16px;
            color: #333;
        }
        table {
            width: 100%;
            border-collapse: collapse;
            margin: 16px 0;
        }
        th, td {
            border: 1px solid #ddd;
            padding: 10px 12px;
            text-align: left;
        }
        th {
            background-color: #0d9488;
            color: white;
            font-weight: 600;
        }
        tr:nth-child(even) {
            background-color: #f8f8f8;
        }
        code {
            background-color: #f5f5f5;
            padding: 2px 6px;
            border-radius: 4px;
            font-family: "Consolas", monospace;
            font-size: 13px;
        }
        pre {
            background-color: #1e1e1e;
            color: #d4d4d4;
            padding: 16px;
            border-radius: 8px;
            overflow-x: auto;
        }
        pre code {
            background-color: transparent;
            color: inherit;
            padding: 0;
        }
        blockquote {
            border-left: 4px solid #0d9488;
            padding-left: 16px;
            color: #666;
            margin: 16px 0;
        }
        .mermaid {
            text-align: center;
            margin: 20px 0;
        }
    `,
    pdf_options: {
        format: 'A4',
        margin: {
            top: '25mm',
            right: '20mm',
            bottom: '25mm',
            left: '20mm'
        },
        printBackground: true
    },
    launch_options: {
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    },
    marked_options: {
        headerIds: true,
        gfm: true
    }
};

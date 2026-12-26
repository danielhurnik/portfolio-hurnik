const basename = (file: string) => file.split(/[\\/]/).pop() ?? file;
const extname = (file: string) => /.(\.[^.]*)$/.exec(basename(file))?.[1] ?? "";

export default { basename, extname };

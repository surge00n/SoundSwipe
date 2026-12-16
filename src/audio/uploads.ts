const urls = new Map<string, string>()

export const registerUpload = (name: string, url: string) => urls.set(name, url)
export const uploadUrl = (name: string) => urls.get(name)

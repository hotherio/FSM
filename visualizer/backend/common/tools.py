from pydantic import BaseModel
from typing import Dict


class BaseFunction:
    # Base class for tools - provides structure but no direct functionality here
    name: str
    description: str
    properties: Dict[str, str]

    def __call__(self, *args, **kwargs):
        raise NotImplementedError("Call method should be implemented in subclasses if execution is needed")



class Token(BaseModel):
    content: str
    validity: int

class ObtainToken(BaseFunction):
    name = 'obtain_token'
    description = "Generate a new JWT token to access our API. It returns the JWT as a string."
    properties: dict[str: str] = {
        "comment": "Why are you calling this function?",
    }
    def __call__(self, comment: str) -> Token: pass



class ImageOutput(BaseModel):
    bytes: bytes # In a real API, you might return a URL or ID instead of raw bytes
    path: str

class GenerateImageFunction(BaseFunction):
    name = 'generate_image'
    description = "A function that generates an image according to a given description and save it to specified location"
    properties: dict[str: str] = {
        "comment": "Why are you calling this function?",
        "image_description": "Description of the image to generate",
        "output_path": "Path where to save the generated image",
        "collage": "list of path to local images files that should be used to generate the image, like a collage"
    }
    def __call__(self, image_description: str, output_path: str, collage: list[str], comment: str) -> ImageOutput: pass



class ImageUpload(BaseModel):
    success: bool
    error: str | None = None
    image_id: str | None = None

class UploadImage(BaseFunction):
    name = 'upload_image'
    description = "Upload an image to our backend. REQUIRE A JWT TOKEN! It returns the ID of the uploaded image."
    properties: dict[str: str] = {
        "comment": "Why are you calling this function?",
        "jwt_token": "JWT tokent to authenticate",
        "path": "Path of the image to upload"
    }
    def __call__(self, jwt_token: str, path: str, comment: str) -> ImageUpload: pass



class ImageSharing(BaseModel):
    success: bool
    error: str | None = None

class ShareImage(BaseFunction):
    name = 'share_image'
    description = "Share the image to a given email IFF the image was already uploaded."
    properties: dict[str: str] = {
        "comment": "Why are you calling this function?",
        "image_id": "ID of the image",
        "email": "email to which we will send the image"
    }
    def __call__(self, image_id: str, email: str, comment: str) -> ImageSharing: pass



class CompanyAnalysis(BaseModel):
    content: str
    path: str

class AnalyzeCompany(BaseFunction):
    name = 'analyze_company'
    description = "Create a company brief by analyzing their website."
    properties: dict[str: str] = {
        "comment": "Why are you calling this function?",
        "company_name": "Name of the company",
        "website_url": "URL of the company's website",
        "path": "Path where to write the analysis"
    }
    def __call__(self, company_name: str, website_url: str, path: str, comment: str) -> CompanyAnalysis: pass

class Colors(BaseModel):
    colors: list[str]

class ExtractWebsiteColors(BaseFunction):
    name = 'extract_website_colors'
    description = "Extract the colors from a website"
    properties: dict[str: str] = {
        "comment": "Why are you calling this function?",
        "company_name": "Name of the company",
        "website_url": "URL of the company's website",
    }
    def __call__(self, company_name: str, website_url: str,comment: str) -> Colors: pass

class WriteFile(BaseFunction):
    name = 'write_file'
    description = "Write a file on the disk"
    properties: dict[str: str] = {
        "comment": "Why are you calling this function?",
        "content": "Full content of the file",
        "path": "Path to the file. Must be relative to /code/"
    }
    def __call__(self, content: str, path: str, comment: str) -> None: pass


class RunPythonScript(BaseFunction):
    name = 'run_python_script'
    description = "Run a python script on the server"
    properties: dict[str: str] = {
        "comment": "Why are you calling this function?",
        "path": "Path to the file. Must be relative to /code/"
    }
    def __call__(self, content: str, path: str, comment: str) -> None: pass

class ScrapeLogo(BaseFunction):
    name = 'scrape_logo'
    description = "Scrape the logo a company given its name and website"
    properties: dict[str: str] = {
        "comment": "Why are you calling this function?",
        "company": "Company name",
        "website": "Website URL",
        "path": "Path where to save the logo. Must be relative to /code/"
    }
    def __call__(self, company: str, website: str, path: str, comment: str) -> None: pass

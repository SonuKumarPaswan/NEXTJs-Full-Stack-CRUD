"use client" 

import {
    ImageKitAbortError,
    ImageKitInvalidRequestError,
    ImageKitServerError,
    ImageKitUploadNetworkError,
    upload,
} from "@imagekit/next";
import { set } from "mongoose";
import { useRef, useState } from "react";


interface FileUploadProps {
    onSuccess: (url: string) => void;
    onProgress: (progress: number) => void;
    fileTypes: "image" | "video";
}

const FileUpload = ({onSuccess,onProgress,fileTypes}: FileUploadProps) => {

   const[uploading, setUploading]=useState(false);
   const[error, setError]=useState<string | null>(null) ;

   const validateFile = (file: File) => {
        if(fileTypes === "video"){
            if(!file.type.startsWith("video/")){
                setError("Invalid video file type");
            }
            if(file.size > 1000 * 1024 * 1024) { // 1GB limit
                setError("File must be less than 1GB");
            }
        }
        return true;
   };
   const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
       const file = e.target.files?.[0];
       if (!file || !validateFile(file)) return;
       setUploading(true);
       setError(null);

       try {
        const authRes = await fetch("/api/auth/imagekit-auth");
        const auth = await authRes.json();
        const res = await upload({
            file,
            fileName: file.name,
            publicKey: process.env.NEXT_PUBLIC_PUBLIC_KEY,  
            signature:auth.signature,
            expire:auth.expire,
            token:auth.token,
            ...auth,
            onProgress: (event) => {
               if(event.lengthComputable && onProgress) {
                   const percent = (event.loaded / event.total) * 100;
                   onProgress(Math.round(percent));
               }
            },
           
        });
        onSuccess(res.url!);
       } catch (error) {
           console.log("uploading failed",error)
       } finally {
           setUploading(false);
       }
   };


    return (
        <>
            <input 
            type="file" 
            accept={fileTypes === "video" ? "video/*" : "image/*"}
            onChange={handleFileChange}
            />
            {
                uploading && <span>Uploading...</span>
            }
        </>
    );
};

export default FileUpload;
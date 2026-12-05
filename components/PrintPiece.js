'use client';
import {useState} from 'react';
export default function PrintPiece({id,title,reference,date}){
 const [ready,R]=useState(false),[failed,F]=useState(false);
 return <section className="wrap section accounting-print"><h1>{title}</h1><p>{date}{reference&&` · ${reference}`}</p><button className="btn acc-no-print" type="button" disabled={!ready} onClick={()=>window.print()}>Imprimer le justificatif</button>{failed&&<p role="alert">Le justificatif n’a pas pu être chargé.</p>}<img className="acc-piece-image" src={`/api/accounting/photo/${id}`} alt="Image du justificatif comptable" onLoad={()=>R(true)} onError={()=>F(true)}/></section>;
}

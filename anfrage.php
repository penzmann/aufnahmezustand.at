<?php
$cfg=['to'=>'daniel@aufnahmezustand.at','name'=>'Aufnahmezustand.at – Die Fotobox','from'=>'daniel@aufnahmezustand.at','dir'=>__DIR__.'/anfragen/','max'=>3];
header('Content-Type:application/json;charset=utf-8');
if($_SERVER['REQUEST_METHOD']!=='POST'){http_response_code(405);exit(json_encode(['ok'=>false,'error'=>'Nur POST.']));}
if(!empty($_POST['fax_nr'])){exit(json_encode(['ok'=>true,'message'=>'Danke!']));}
$ip=$_SERVER['REMOTE_ADDR']??'x';if(!is_dir($cfg['dir']))mkdir($cfg['dir'],0750,true);
$rf=$cfg['dir'].'.r_'.md5($ip).'.json';$rd=file_exists($rf)?array_filter(json_decode(file_get_contents($rf),true)?:[],fn($t)=>$t>time()-3600):[];
if(count($rd)>=$cfg['max']){http_response_code(429);exit(json_encode(['ok'=>false,'error'=>'Zu viele Anfragen.']));}
$rd[]=time();file_put_contents($rf,json_encode($rd));
$f=[];foreach(['vorname','nachname','email','telefon','event','datum','paket','ort','nachricht'] as $k)$f[$k]=htmlspecialchars(trim($_POST[$k]??''),ENT_QUOTES,'UTF-8');
$err=[];if(strlen($f['vorname'])<2)$err[]='Vorname fehlt.';if(strlen($f['nachname'])<2)$err[]='Nachname fehlt.';if(!filter_var($f['email'],FILTER_VALIDATE_EMAIL))$err[]='E-Mail ungueltig.';
if($err){http_response_code(400);exit(json_encode(['ok'=>false,'error'=>implode(' ',$err)]));}
$id='ANF-'.date('Ymd').'-'.strtoupper(substr(md5(uniqid()),0,5));
$h="MIME-Version:1.0\r\nContent-Type:text/html;charset=UTF-8\r\nFrom:{$cfg['name']} <{$cfg['from']}>\r\nReply-To:{$f['vorname']} {$f['nachname']} <{$f['email']}>";
$b='<html><body style="font-family:system-ui;padding:16px"><div style="max-width:500px;margin:auto;background:#ffffff;border-radius:14px;overflow:hidden;color:#333;border:1px solid #ddd"><div style="padding:16px 20px;border-bottom:2px solid #D4AF37;background:#fafafa"><b style="color:#B8860B">Neue Anfrage</b> <span style="font-size:10px;color:#999">'.$id.'</span></div><div style="padding:16px 20px;font-size:13px"><b style="color:#111">'.$f['vorname'].' '.$f['nachname'].'</b><br>'.$f['email'].' · '.($f['telefon']?:'–').'<br>Event: '.($f['event']?:'–').' · '.($f['datum']?date('d.m.Y',strtotime($f['datum'])):'–').'<br>Paket: <b style="color:#B8860B">'.($f['paket']?:'–').'</b> · Ort: '.($f['ort']?:'–').($f['nachricht']?'<div style="margin-top:10px;padding:8px;background:#f5f5f5;border-radius:6px;border:1px solid #eee;color:#333">'.$f['nachricht'].'</div>':'').'</div></div></body></html>';
mail($cfg['to'],'=?UTF-8?B?'.base64_encode('Anfrage: '.$f['vorname'].' '.$f['nachname']).'?=',$b,$h);
file_put_contents($cfg['dir'].$id.'.json',json_encode(['id'=>$id,'zeit'=>date('c'),'felder'=>$f,'ip'=>$ip],JSON_PRETTY_PRINT|JSON_UNESCAPED_UNICODE));
echo json_encode(['ok'=>true,'id'=>$id,'message'=>'Vielen Dank! Wir melden uns innerhalb von 24 Stunden.']);

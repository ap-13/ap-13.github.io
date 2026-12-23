---
title: Measuring stars through dust
description: PhD research on calibrating u-band measurements of crowded star fields, with automated processing of more than 1 TB of observations.
order: 2
featured: true
figure: blend
field: Astrophysics
context: PhD research
period: ongoing
question: How bright is a star when its neighbours blur into it and dust dims its light?
finding: I automated the processing of more than 1 TB of observations. I’m now calibrating the u-band measurements and modelling their errors.
part: I write the software that processes the observations, checks the measurements and models their errors.
---

## The problem

Measuring the brightness of a star is fairly simple when it sits alone on a dark sky. Along the plane of the Milky Way it rarely does. Stars overlap, so light from one spills into the measurement of the next. Dust lies between us and them, and it dims blue and ultraviolet light more than red.

## Why calibrate

A camera counts light. That count depends on the star, but also on the air that night, the telescope and the detector. Calibration separates these effects, so that a star gets the same brightness in every image it appears in.

<p class="key">A small error in u-band brightness can look just like a little more dust.</p>

The u band covers light around the violet edge of what the eye can see, where dust has a strong effect. That makes it informative, and it leaves little room for careless calibration.

## My part

My PhD work combines u-band measurements from MegaCam, a camera on the Canada–France–Hawaii Telescope (CFHT), with optical data from the Pan-STARRS survey. I write the software that turns the observations into measurements ready for analysis.

## The method

Processing is automated across more than 1 TB of observations, with quality checks along the way. The measurements are saved as Parquet files, a table format that suits large datasets.

Two statistical steps follow. Error modelling estimates how far each measurement can be trusted. Bias correction deals with errors that lean in one direction, which collecting more data would not average away.

## Where it stands

Calibration is still under way, so there are no scientific results on this page. My [research page](../../research/) explains why the measurement matters.
